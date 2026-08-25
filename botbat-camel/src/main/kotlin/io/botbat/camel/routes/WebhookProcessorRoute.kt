package io.botbat.camel.routes

import io.botbat.camel.model.messaging.ChannelType
import io.botbat.camel.model.messaging.UnifiedInboundMessage
import io.botbat.camel.model.webhook.WebhookPayload
import io.botbat.camel.model.workflow.IntegrationRequest
import io.botbat.camel.model.workflow.IntegrationResponse
import io.botbat.camel.model.workflow.ResponseMetadata
import io.botbat.camel.model.workflow.ResponseStatus
import io.botbat.camel.processors.WebhookSignatureProcessor
import com.fasterxml.jackson.databind.ObjectMapper
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import org.apache.camel.Exchange
import org.apache.camel.LoggingLevel
import org.apache.camel.builder.RouteBuilder
import java.time.Instant
import java.util.UUID

/**
 * Routes for processing inbound webhooks from external providers.
 *
 * The main entry point is `direct:webhook-processor` which reads an
 * [IntegrationRequest], extracts the provider from the payload, and routes
 * to a provider-specific sub-route for signature verification, payload
 * transformation, and internal dispatch.
 *
 * A RabbitMQ consumer on the `Camel-webhook-processor` queue feeds into the
 * same processing pipeline for asynchronous webhook handling.
 */
@ApplicationScoped
class WebhookProcessorRoute : RouteBuilder() {

    @Inject
    lateinit var webhookSignatureProcessor: WebhookSignatureProcessor

    @Inject
    lateinit var objectMapper: ObjectMapper

    override fun configure() {

        // -----------------------------------------------------------------
        // Main entry point (synchronous via direct)
        // -----------------------------------------------------------------
        from("direct:webhook-processor")
            .routeId("webhook-processor")
            .log(LoggingLevel.DEBUG, "Processing webhook for requestId=\${header.CamelRequestId}")
            .process { exchange ->
                val request = exchange.getIn().getBody(IntegrationRequest::class.java)
                exchange.getIn().setHeader("CamelRequestId", request.requestId)
                exchange.getIn().setHeader("CamelIntegrationName", request.integrationName)
                exchange.getIn().setHeader("CamelOrganizationId", request.organizationId)

                val provider = (request.payload["provider"] as? String)?.lowercase() ?: "generic"
                exchange.getIn().setHeader("CamelWebhookProvider", provider)

                // Propagate webhook-specific headers from payload for signature verification
                val webhookHeaders = request.payload["headers"]
                if (webhookHeaders is Map<*, *>) {
                    @Suppress("UNCHECKED_CAST")
                    val headersMap = webhookHeaders as Map<String, String>
                    headersMap.forEach { (key, value) ->
                        exchange.getIn().setHeader(key, value)
                    }
                }

                // Store raw body for signature verification
                val rawBody = request.payload["rawBody"] as? String ?: objectMapper.writeValueAsString(request.payload)
                exchange.getIn().setHeader("CamelWebhookRawBody", rawBody)
            }
            .choice()
                .`when`(header("CamelWebhookProvider").isEqualTo("whatsapp"))
                    .to("direct:webhook-whatsapp")
                .`when`(header("CamelWebhookProvider").isEqualTo("twilio"))
                    .to("direct:webhook-twilio")
                .`when`(header("CamelWebhookProvider").isEqualTo("telegram"))
                    .to("direct:webhook-telegram")
                .`when`(header("CamelWebhookProvider").isEqualTo("stripe"))
                    .to("direct:webhook-stripe")
                .otherwise()
                    .to("direct:webhook-generic")
            .end()

        // -----------------------------------------------------------------
        // RabbitMQ consumer — feeds into the same pipeline
        // -----------------------------------------------------------------
        from("rabbitmq:Camel-webhook-processor?queue=Camel-webhook-processor&autoDelete=false&durable=true")
            .routeId("webhook-processor-rabbitmq")
            .log(LoggingLevel.DEBUG, "Received webhook message from RabbitMQ")
            .unmarshal().json(IntegrationRequest::class.java)
            .to("direct:webhook-processor")

        // -----------------------------------------------------------------
        // WhatsApp sub-route
        // -----------------------------------------------------------------
        from("direct:webhook-whatsapp")
            .routeId("webhook-whatsapp")
            .log(LoggingLevel.DEBUG, "Processing WhatsApp webhook")
            .process { exchange ->
                // Restore raw body for signature verification
                val rawBody = exchange.getIn().getHeader("CamelWebhookRawBody", "", String::class.java)
                exchange.setProperty("OriginalBody", exchange.getIn().body)
                exchange.getIn().body = rawBody
            }
            .process(webhookSignatureProcessor)
            .process { exchange ->
                // Restore original body after signature verification
                exchange.getIn().body = exchange.getProperty("OriginalBody")
            }
            .process { exchange ->
                val request = exchange.getIn().getBody(IntegrationRequest::class.java)
                val payload = request.payload

                // Transform WhatsApp webhook payload to unified inbound message
                val inboundMessage = UnifiedInboundMessage(
                    messageId = payload["messageId"] as? String ?: UUID.randomUUID().toString(),
                    channelType = ChannelType.WHATSAPP_DIRECT,
                    channelUserId = payload["from"] as? String ?: "",
                    sessionId = payload["sessionId"] as? String,
                    text = payload["text"] as? String,
                    payload = payload["messagePayload"] as? Map<String, Any?>,
                    rawPayload = payload,
                    metadata = mapOf("provider" to "whatsapp", "organizationId" to request.organizationId)
                )

                exchange.getIn().body = IntegrationRequest(
                    requestId = request.requestId,
                    integrationName = "channel-gateway",
                    action = "route-inbound",
                    organizationId = request.organizationId,
                    workflowExecutionId = request.workflowExecutionId,
                    payload = objectMapper.convertValue(inboundMessage, Map::class.java) as Map<String, Any?>,
                    metadata = request.metadata
                )
            }
            .to("direct:channel-gateway")
            .process { exchange -> wrapResponse(exchange, "webhook-whatsapp") }

        // -----------------------------------------------------------------
        // Twilio sub-route
        // -----------------------------------------------------------------
        from("direct:webhook-twilio")
            .routeId("webhook-twilio")
            .log(LoggingLevel.DEBUG, "Processing Twilio webhook")
            .process { exchange ->
                val rawBody = exchange.getIn().getHeader("CamelWebhookRawBody", "", String::class.java)
                exchange.setProperty("OriginalBody", exchange.getIn().body)
                exchange.getIn().body = rawBody
            }
            .process(webhookSignatureProcessor)
            .process { exchange ->
                exchange.getIn().body = exchange.getProperty("OriginalBody")
            }
            .process { exchange ->
                val request = exchange.getIn().getBody(IntegrationRequest::class.java)
                val payload = request.payload

                val channelType = if (payload["channel"] == "whatsapp") ChannelType.WHATSAPP_TWILIO else ChannelType.SMS

                val inboundMessage = UnifiedInboundMessage(
                    messageId = payload["MessageSid"] as? String ?: UUID.randomUUID().toString(),
                    channelType = channelType,
                    channelUserId = payload["From"] as? String ?: "",
                    text = payload["Body"] as? String,
                    rawPayload = payload,
                    metadata = mapOf("provider" to "twilio", "organizationId" to request.organizationId)
                )

                exchange.getIn().body = IntegrationRequest(
                    requestId = request.requestId,
                    integrationName = "channel-gateway",
                    action = "route-inbound",
                    organizationId = request.organizationId,
                    workflowExecutionId = request.workflowExecutionId,
                    payload = objectMapper.convertValue(inboundMessage, Map::class.java) as Map<String, Any?>,
                    metadata = request.metadata
                )
            }
            .to("direct:channel-gateway")
            .process { exchange -> wrapResponse(exchange, "webhook-twilio") }

        // -----------------------------------------------------------------
        // Telegram sub-route
        // -----------------------------------------------------------------
        from("direct:webhook-telegram")
            .routeId("webhook-telegram")
            .log(LoggingLevel.DEBUG, "Processing Telegram webhook")
            .process { exchange ->
                val rawBody = exchange.getIn().getHeader("CamelWebhookRawBody", "", String::class.java)
                exchange.setProperty("OriginalBody", exchange.getIn().body)
                exchange.getIn().body = rawBody
            }
            .process(webhookSignatureProcessor)
            .process { exchange ->
                exchange.getIn().body = exchange.getProperty("OriginalBody")
            }
            .process { exchange ->
                val request = exchange.getIn().getBody(IntegrationRequest::class.java)
                val payload = request.payload

                @Suppress("UNCHECKED_CAST")
                val message = payload["message"] as? Map<String, Any?> ?: emptyMap()
                @Suppress("UNCHECKED_CAST")
                val from = message["from"] as? Map<String, Any?> ?: emptyMap()

                val inboundMessage = UnifiedInboundMessage(
                    messageId = (message["message_id"] ?: UUID.randomUUID()).toString(),
                    channelType = ChannelType.TELEGRAM,
                    channelUserId = (from["id"] ?: "").toString(),
                    text = message["text"] as? String,
                    rawPayload = payload,
                    metadata = mapOf("provider" to "telegram", "organizationId" to request.organizationId)
                )

                exchange.getIn().body = IntegrationRequest(
                    requestId = request.requestId,
                    integrationName = "channel-gateway",
                    action = "route-inbound",
                    organizationId = request.organizationId,
                    workflowExecutionId = request.workflowExecutionId,
                    payload = objectMapper.convertValue(inboundMessage, Map::class.java) as Map<String, Any?>,
                    metadata = request.metadata
                )
            }
            .to("direct:channel-gateway")
            .process { exchange -> wrapResponse(exchange, "webhook-telegram") }

        // -----------------------------------------------------------------
        // Stripe sub-route — payment events go to data store, not channel gateway
        // -----------------------------------------------------------------
        from("direct:webhook-stripe")
            .routeId("webhook-stripe")
            .log(LoggingLevel.DEBUG, "Processing Stripe webhook")
            .process { exchange ->
                val rawBody = exchange.getIn().getHeader("CamelWebhookRawBody", "", String::class.java)
                exchange.setProperty("OriginalBody", exchange.getIn().body)
                exchange.getIn().body = rawBody
            }
            .process(webhookSignatureProcessor)
            .process { exchange ->
                exchange.getIn().body = exchange.getProperty("OriginalBody")
            }
            .process { exchange ->
                val request = exchange.getIn().getBody(IntegrationRequest::class.java)
                val payload = request.payload

                val eventType = payload["type"] as? String ?: "unknown"
                val eventData = payload["data"] as? Map<*, *> ?: emptyMap<String, Any?>()

                log.info("Stripe event received: type={}, requestId={}", eventType, request.requestId)

                // Transform to internal event format for data store
                val eventPayload = mapOf(
                    "eventType" to eventType,
                    "provider" to "stripe",
                    "data" to eventData,
                    "organizationId" to request.organizationId,
                    "timestamp" to Instant.now().toString()
                )

                exchange.getIn().body = eventPayload
                exchange.getIn().setHeader("CamelStripeEventType", eventType)
            }
            .to("sql:INSERT INTO webhook_events (provider, event_type, payload, organization_id, created_at) " +
                "VALUES ('stripe', :#${"\${header.CamelStripeEventType}"}, :#${"\${body}"}, " +
                ":#${"\${header.CamelOrganizationId}"}, now())?dataSource=#default")
            .process { exchange -> wrapResponse(exchange, "webhook-stripe") }

        // -----------------------------------------------------------------
        // Generic sub-route — no signature validation, log and store
        // -----------------------------------------------------------------
        from("direct:webhook-generic")
            .routeId("webhook-generic")
            .log(LoggingLevel.INFO, "Processing generic webhook (no signature validation)")
            .process { exchange ->
                val body = exchange.getIn().body
                val request = if (body is IntegrationRequest) body else null

                val provider = exchange.getIn().getHeader("CamelWebhookProvider", "generic", String::class.java)
                val requestId = exchange.getIn().getHeader("CamelRequestId", UUID.randomUUID().toString(), String::class.java)
                val orgId = exchange.getIn().getHeader("CamelOrganizationId", "", String::class.java)

                log.info("Generic webhook received: provider={}, requestId={}", provider, requestId)

                val eventPayload = mapOf(
                    "eventType" to "generic_webhook",
                    "provider" to provider,
                    "data" to (request?.payload ?: emptyMap()),
                    "organizationId" to orgId,
                    "timestamp" to Instant.now().toString()
                )

                exchange.getIn().body = eventPayload
            }
            .to("sql:INSERT INTO webhook_events (provider, event_type, payload, organization_id, created_at) " +
                "VALUES ('generic', 'generic_webhook', :#${"\${body}"}, " +
                ":#${"\${header.CamelOrganizationId}"}, now())?dataSource=#default")
            .process { exchange -> wrapResponse(exchange, "webhook-generic") }
    }

    /**
     * Wraps the current exchange body in an [IntegrationResponse] with a SUCCESS status.
     */
    private fun wrapResponse(exchange: Exchange, integrationName: String) {
        val startTime = exchange.getProperty(Exchange.CREATED_TIMESTAMP, Long::class.java) ?: System.currentTimeMillis()
        val requestId = exchange.getIn().getHeader("CamelRequestId", "", String::class.java)

        val currentBody = exchange.getIn().body
        val resultMap = when (currentBody) {
            is Map<*, *> -> {
                @Suppress("UNCHECKED_CAST")
                currentBody as Map<String, Any?>
            }
            is IntegrationResponse -> return // Already wrapped
            else -> mapOf("data" to currentBody)
        }

        exchange.getIn().body = IntegrationResponse(
            requestId = requestId,
            integrationName = integrationName,
            status = ResponseStatus.SUCCESS,
            result = resultMap,
            metadata = ResponseMetadata(
                processingTimeMs = System.currentTimeMillis() - startTime,
                timestamp = Instant.now().toString()
            )
        )
    }
}
