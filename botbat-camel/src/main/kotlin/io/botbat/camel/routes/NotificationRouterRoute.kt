package io.botbat.camel.routes

import io.botbat.camel.model.messaging.ChannelType
import io.botbat.camel.model.notification.NotificationRequest
import io.botbat.camel.model.workflow.IntegrationRequest
import io.botbat.camel.model.workflow.IntegrationResponse
import io.botbat.camel.model.workflow.ResponseMetadata
import io.botbat.camel.model.workflow.ResponseStatus
import io.botbat.camel.processors.TemplateRenderProcessor
import com.fasterxml.jackson.databind.ObjectMapper
import com.fasterxml.jackson.module.kotlin.convertValue
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import jakarta.inject.Named
import org.apache.camel.Exchange
import org.apache.camel.LoggingLevel
import org.apache.camel.builder.RouteBuilder
import java.time.Instant
import java.util.UUID

/**
 * Routes for multi-channel notification delivery.
 *
 * The main entry point is `direct:notification-router` which reads an
 * [IntegrationRequest], extracts a [NotificationRequest] from the payload,
 * and uses the Recipient List EIP to fan out to each requested channel.
 *
 * Before sending to each channel, the notification body is rendered through
 * the [TemplateRenderProcessor] for variable interpolation.
 *
 * A RabbitMQ consumer on the `Camel-notification-router` queue feeds into
 * the same pipeline for asynchronous notification processing.
 */
@ApplicationScoped
class NotificationRouterRoute : RouteBuilder() {

    @Inject
    lateinit var templateRenderProcessor: TemplateRenderProcessor

    @Inject
    lateinit var objectMapper: ObjectMapper

    override fun configure() {

        // -----------------------------------------------------------------
        // Main entry point (synchronous via direct)
        // -----------------------------------------------------------------
        from("direct:notification-router")
            .routeId("notification-router")
            .log(LoggingLevel.DEBUG, "Routing notification for requestId=\${header.CamelRequestId}")
            .process { exchange ->
                val request = exchange.getIn().getBody(IntegrationRequest::class.java)
                exchange.getIn().setHeader("CamelRequestId", request.requestId)
                exchange.getIn().setHeader("CamelIntegrationName", request.integrationName)
                exchange.getIn().setHeader("CamelOrganizationId", request.organizationId)

                // Deserialize NotificationRequest from payload
                val notificationRequest: NotificationRequest = objectMapper.convertValue(request.payload)
                exchange.setProperty("NotificationRequest", notificationRequest)
                exchange.setProperty("OriginalIntegrationRequest", request)

                // Resolve the recipient list endpoints
                val endpoints = resolveEndpoints(notificationRequest)
                exchange.getIn().setHeader("CamelNotificationEndpoints", endpoints)

                log.info(
                    "Notification routing: requestId={}, channels={}, recipientId={}",
                    request.requestId,
                    notificationRequest.channels,
                    notificationRequest.recipientId
                )
            }
            // Render template before distributing
            .process { exchange ->
                val notification = exchange.getProperty("NotificationRequest", NotificationRequest::class.java)

                // Set up template rendering context
                exchange.getIn().setHeader("CamelTemplate", notification.body)
                exchange.getIn().setHeader("CamelTemplateVariables", notification.variables)
                exchange.getIn().setHeader("CamelStrictTemplate", true)
            }
            .process(templateRenderProcessor)
            .process { exchange ->
                // Store the rendered body
                val renderedBody = exchange.getIn().getBody(String::class.java)
                exchange.setProperty("RenderedBody", renderedBody)
            }
            // Fan out to each channel using Recipient List EIP
            .recipientList(header("CamelNotificationEndpoints"))
                .delimiter(",")
                .parallelProcessing()
                .stopOnException(false)
                .aggregationStrategy { oldExchange, newExchange ->
                    aggregateDeliveryResults(oldExchange, newExchange)
                }
            .end()
            // Wrap aggregated results in IntegrationResponse
            .process { exchange -> wrapNotificationResponse(exchange) }

        // -----------------------------------------------------------------
        // RabbitMQ consumer — feeds into the same pipeline
        // -----------------------------------------------------------------
        from("rabbitmq:Camel-notification-router?queue=Camel-notification-router&autoDelete=false&durable=true")
            .routeId("notification-router-rabbitmq")
            .log(LoggingLevel.DEBUG, "Received notification message from RabbitMQ")
            .unmarshal().json(IntegrationRequest::class.java)
            .to("direct:notification-router")

        // -----------------------------------------------------------------
        // Per-channel preparation sub-routes
        // -----------------------------------------------------------------
        from("direct:notification-channel-email")
            .routeId("notification-channel-email")
            .log(LoggingLevel.DEBUG, "Preparing email notification")
            .process { exchange ->
                prepareChannelRequest(exchange, ChannelType.EMAIL)
            }
            .to("direct:channel-gateway")

        from("direct:notification-channel-sms")
            .routeId("notification-channel-sms")
            .log(LoggingLevel.DEBUG, "Preparing SMS notification")
            .process { exchange ->
                prepareChannelRequest(exchange, ChannelType.SMS)
            }
            .to("direct:channel-gateway")

        from("direct:notification-channel-whatsapp")
            .routeId("notification-channel-whatsapp")
            .log(LoggingLevel.DEBUG, "Preparing WhatsApp notification")
            .process { exchange ->
                prepareChannelRequest(exchange, ChannelType.WHATSAPP_DIRECT)
            }
            .to("direct:channel-gateway")

        from("direct:notification-channel-push")
            .routeId("notification-channel-push")
            .log(LoggingLevel.INFO, "Push notification channel is not yet implemented; skipping delivery")
            .process { exchange ->
                exchange.getIn().body = mapOf(
                    "channel" to "push",
                    "status" to "skipped",
                    "reason" to "Push notification channel not yet implemented"
                )
            }
    }

    /**
     * Resolves notification channels to Camel endpoint URIs for the Recipient List EIP.
     *
     * @param request The notification request containing the list of target channels.
     * @return A comma-separated string of Camel direct endpoint URIs.
     */
    fun resolveEndpoints(request: NotificationRequest): String {
        return request.channels.mapNotNull { channel ->
            when (channel.lowercase()) {
                "email" -> "direct:notification-channel-email"
                "sms" -> "direct:notification-channel-sms"
                "whatsapp" -> "direct:notification-channel-whatsapp"
                "push" -> "direct:notification-channel-push"
                else -> {
                    log.warn("Unknown notification channel '{}', skipping", channel)
                    null
                }
            }
        }.joinToString(",")
    }

    /**
     * Prepares an [IntegrationRequest] for the channel-gateway route with the
     * rendered notification body and appropriate channel type.
     */
    private fun prepareChannelRequest(exchange: Exchange, channelType: ChannelType) {
        val notification = exchange.getProperty("NotificationRequest", NotificationRequest::class.java)
        val originalRequest = exchange.getProperty("OriginalIntegrationRequest", IntegrationRequest::class.java)
        val renderedBody = exchange.getProperty("RenderedBody", String::class.java) ?: notification.body

        val channelPayload = mapOf(
            "channelType" to channelType.name,
            "recipientId" to notification.recipientId,
            "recipientEmail" to notification.recipientEmail,
            "recipientPhone" to notification.recipientPhone,
            "subject" to notification.subject,
            "body" to renderedBody,
            "templateId" to notification.templateId,
            "priority" to notification.priority
        )

        exchange.getIn().setHeader("CamelChannelType", channelType.name)

        exchange.getIn().body = IntegrationRequest(
            requestId = originalRequest.requestId + "-" + channelType.name.lowercase(),
            integrationName = "channel-gateway",
            action = "route-outbound",
            organizationId = originalRequest.organizationId,
            workflowExecutionId = originalRequest.workflowExecutionId,
            payload = channelPayload,
            metadata = originalRequest.metadata
        )
    }

    /**
     * Aggregates delivery results from multiple channel endpoints.
     */
    private fun aggregateDeliveryResults(oldExchange: Exchange?, newExchange: Exchange): Exchange {
        if (oldExchange == null) {
            // First result — initialize the list
            val results = mutableListOf<Map<String, Any?>>()
            results.add(extractDeliveryResult(newExchange))
            newExchange.setProperty("DeliveryResults", results)
            return newExchange
        }

        @Suppress("UNCHECKED_CAST")
        val results = oldExchange.getProperty("DeliveryResults", MutableList::class.java) as MutableList<Map<String, Any?>>
        results.add(extractDeliveryResult(newExchange))
        oldExchange.setProperty("DeliveryResults", results)
        return oldExchange
    }

    /**
     * Extracts a delivery result map from a channel exchange.
     */
    private fun extractDeliveryResult(exchange: Exchange): Map<String, Any?> {
        val channel = exchange.getIn().getHeader("CamelChannelType", "unknown", String::class.java)
        val body = exchange.getIn().body

        return when (body) {
            is IntegrationResponse -> mapOf(
                "channel" to channel,
                "status" to body.status.name,
                "result" to body.result,
                "error" to body.error
            )
            is Map<*, *> -> {
                @Suppress("UNCHECKED_CAST")
                mapOf("channel" to channel) + (body as Map<String, Any?>)
            }
            else -> mapOf(
                "channel" to channel,
                "status" to "UNKNOWN",
                "data" to body
            )
        }
    }

    /**
     * Wraps the aggregated delivery results in an [IntegrationResponse].
     */
    private fun wrapNotificationResponse(exchange: Exchange) {
        val requestId = exchange.getIn().getHeader("CamelRequestId", "", String::class.java)
        val integrationName = exchange.getIn().getHeader("CamelIntegrationName", "notification-router", String::class.java)

        @Suppress("UNCHECKED_CAST")
        val results = exchange.getProperty("DeliveryResults", emptyList<Map<String, Any?>>()) as List<Map<String, Any?>>

        val allSucceeded = results.all { it["status"] == ResponseStatus.SUCCESS.name }
        val anySucceeded = results.any { it["status"] == ResponseStatus.SUCCESS.name }

        val status = when {
            allSucceeded -> ResponseStatus.SUCCESS
            anySucceeded -> ResponseStatus.PARTIAL
            else -> ResponseStatus.FAILURE
        }

        exchange.getIn().body = IntegrationResponse(
            requestId = requestId,
            integrationName = integrationName,
            status = status,
            result = mapOf(
                "deliveryResults" to results,
                "totalChannels" to results.size,
                "succeeded" to results.count { it["status"] == ResponseStatus.SUCCESS.name }
            ),
            metadata = ResponseMetadata(
                processingTimeMs = System.currentTimeMillis() -
                    (exchange.getProperty(Exchange.CREATED_TIMESTAMP, Long::class.java) ?: System.currentTimeMillis()),
                timestamp = Instant.now().toString()
            )
        )
    }
}
