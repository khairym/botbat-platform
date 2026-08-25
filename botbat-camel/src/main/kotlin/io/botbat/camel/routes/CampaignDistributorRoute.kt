package io.botbat.camel.routes

import io.botbat.camel.model.campaign.CampaignBatchResult
import io.botbat.camel.model.campaign.CampaignMessage
import io.botbat.camel.model.campaign.CampaignMessageBatch
import io.botbat.camel.model.campaign.MessageDeliveryResult
import io.botbat.camel.model.campaign.MessageDeliveryStatus
import io.botbat.camel.model.workflow.ErrorInfo
import io.botbat.camel.model.workflow.IntegrationRequest
import io.botbat.camel.model.workflow.IntegrationResponse
import io.botbat.camel.model.workflow.ResponseMetadata
import io.botbat.camel.model.workflow.ResponseStatus
import com.fasterxml.jackson.databind.ObjectMapper
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import org.apache.camel.AggregationStrategy
import org.apache.camel.Exchange
import org.apache.camel.LoggingLevel
import org.apache.camel.builder.RouteBuilder
import org.apache.camel.model.dataformat.JsonLibrary
import java.time.Instant
import java.util.UUID

@ApplicationScoped
class CampaignDistributorRoute : RouteBuilder() {

    @Inject
    lateinit var objectMapper: ObjectMapper

    override fun configure() {

        // =====================================================================
        // RabbitMQ consumer — deserializes and forwards to direct distributor
        // =====================================================================
        from(
            "rabbitmq:Camel-campaign-distributor" +
                "?exchangeType=direct" +
                "&autoDelete=false" +
                "&durable=true" +
                "&queue=camel.campaign.distributor" +
                "&routingKey=campaign.distribute"
        )
            .routeId("campaign-distributor-rabbitmq-consumer")
            .log(LoggingLevel.DEBUG, "io.botbat.camel.routes.CampaignDistributorRoute", "Received campaign batch from RabbitMQ")
            .unmarshal().json(JsonLibrary.Jackson, IntegrationRequest::class.java)
            .to("direct:campaign-distributor")

        // =====================================================================
        // Main distributor — splits batch, rate limits, routes to gateway
        // =====================================================================
        from("direct:campaign-distributor")
            .routeId("campaign-distributor-main")
            .log(LoggingLevel.INFO, "io.botbat.camel.routes.CampaignDistributorRoute", "Processing campaign distribution request")
            .process { exchange ->
                val request = exchange.getIn().getBody(IntegrationRequest::class.java)
                exchange.setProperty("integrationRequest", request)
                exchange.getIn().setHeader("CamelRequestId", request.requestId)
                exchange.getIn().setHeader("CamelIntegrationName", request.integrationName)

                // Convert the payload map into a CampaignMessageBatch
                val batch = objectMapper.convertValue(request.payload, CampaignMessageBatch::class.java)
                exchange.setProperty("campaignBatch", batch)
                exchange.setProperty("organizationId", request.organizationId)
                exchange.getIn().body = batch.messages

                log.info(
                    "Campaign batch [{}] for campaign [{}]: {} messages in batch {}/{}",
                    batch.batchId, batch.campaignId, batch.messages.size,
                    batch.batchNumber, batch.totalBatches
                )
            }
            // Split the list of CampaignMessage, aggregate results
            .split(body(), CampaignMessageAggregationStrategy())
                .parallelProcessing()
                .stopOnException()
                .log(LoggingLevel.DEBUG, "io.botbat.camel.routes.CampaignDistributorRoute", "Processing campaign message: \${body}")
                // Rate limiting via throttle EIP (acts as the rate limiter for campaign sends)
                .throttle(constant(50)).timePeriodMillis(1000)
                .process { exchange ->
                    val message = exchange.getIn().getBody(CampaignMessage::class.java)

                    // Build an IntegrationRequest to route through the channel gateway
                    val outboundPayload = mutableMapOf<String, Any?>(
                        "channelType" to message.channelType,
                        "messageId" to message.messageId,
                        "sessionId" to (message.channelId ?: message.campaignId),
                        "recipientId" to (message.phone ?: message.email ?: message.contactId),
                        "text" to message.messageContent
                    )

                    // Add template data if present
                    if (message.templateData != null) {
                        outboundPayload["templateData"] = message.templateData
                    }

                    val gatewayRequest = IntegrationRequest(
                        requestId = message.messageId,
                        integrationName = "campaign-distributor",
                        action = "route-outbound",
                        organizationId = exchange.getProperty("organizationId", String::class.java) ?: "",
                        payload = outboundPayload,
                        metadata = null
                    )

                    exchange.getIn().body = gatewayRequest
                    exchange.setProperty("campaignMessage", message)
                }
                .to("direct:channel-gateway")
                // Convert gateway response into a MessageDeliveryResult
                .process { exchange ->
                    val message = exchange.getProperty("campaignMessage", CampaignMessage::class.java)
                    val response = exchange.getIn().body

                    val deliveryResult = if (response is IntegrationResponse && response.status == ResponseStatus.SUCCESS) {
                        MessageDeliveryResult(
                            messageId = message?.messageId ?: "unknown",
                            contactId = message?.contactId ?: "unknown",
                            status = MessageDeliveryStatus.SENT,
                            providerMessageId = response.result?.get("providerMessageId") as? String,
                            sentAt = System.currentTimeMillis()
                        )
                    } else {
                        val errorMsg = if (response is IntegrationResponse) {
                            response.error?.message ?: "Unknown delivery error"
                        } else {
                            "Unexpected response type"
                        }
                        MessageDeliveryResult(
                            messageId = message?.messageId ?: "unknown",
                            contactId = message?.contactId ?: "unknown",
                            status = MessageDeliveryStatus.FAILED,
                            error = errorMsg,
                            sentAt = System.currentTimeMillis()
                        )
                    }
                    exchange.getIn().body = deliveryResult
                }
            .end()
            // After aggregation, build the final batch result and response
            .process { exchange ->
                val request = exchange.getProperty("integrationRequest", IntegrationRequest::class.java)
                val batch = exchange.getProperty("campaignBatch", CampaignMessageBatch::class.java)

                @Suppress("UNCHECKED_CAST")
                val deliveryResults = exchange.getIn().getBody(List::class.java) as? List<MessageDeliveryResult>
                    ?: emptyList()

                val successCount = deliveryResults.count { it.status == MessageDeliveryStatus.SENT }
                val failureCount = deliveryResults.count { it.status == MessageDeliveryStatus.FAILED }

                val batchResult = CampaignBatchResult(
                    batchId = batch?.batchId ?: "unknown",
                    campaignId = batch?.campaignId ?: "unknown",
                    executionId = batch?.executionId ?: "unknown",
                    totalMessages = deliveryResults.size,
                    successCount = successCount,
                    failureCount = failureCount,
                    results = deliveryResults
                )

                val responseStatus = when {
                    failureCount == 0 -> ResponseStatus.SUCCESS
                    successCount == 0 -> ResponseStatus.FAILURE
                    else -> ResponseStatus.PARTIAL
                }

                exchange.getIn().body = IntegrationResponse(
                    requestId = request?.requestId ?: "unknown",
                    integrationName = request?.integrationName ?: "campaign-distributor",
                    status = responseStatus,
                    result = objectMapper.convertValue(batchResult, Map::class.java) as Map<String, Any?>,
                    error = if (failureCount > 0) ErrorInfo(
                        code = "PARTIAL_DELIVERY",
                        message = "$failureCount of ${deliveryResults.size} messages failed to deliver",
                        retryable = true
                    ) else null,
                    metadata = ResponseMetadata(
                        timestamp = Instant.now().toString()
                    )
                )

                log.info(
                    "Campaign batch [{}] completed: {}/{} succeeded, {}/{} failed",
                    batch?.batchId, successCount, deliveryResults.size,
                    failureCount, deliveryResults.size
                )
            }
    }

    /**
     * Aggregation strategy that collects individual [MessageDeliveryResult] objects
     * into a single list as the splitter processes each campaign message.
     */
    class CampaignMessageAggregationStrategy : AggregationStrategy {
        override fun aggregate(oldExchange: Exchange?, newExchange: Exchange): Exchange {
            val deliveryResult = newExchange.getIn().getBody(MessageDeliveryResult::class.java)

            if (oldExchange == null) {
                val results = mutableListOf<MessageDeliveryResult>()
                if (deliveryResult != null) {
                    results.add(deliveryResult)
                }
                newExchange.getIn().body = results
                return newExchange
            }

            @Suppress("UNCHECKED_CAST")
            val results = oldExchange.getIn().getBody(List::class.java) as MutableList<MessageDeliveryResult>
            if (deliveryResult != null) {
                results.add(deliveryResult)
            }
            return oldExchange
        }
    }
}
