package io.botbat.camel.routes

import io.botbat.camel.model.messaging.ChannelType
import io.botbat.camel.model.messaging.UnifiedInboundMessage
import io.botbat.camel.model.messaging.UnifiedOutboundMessage
import io.botbat.camel.model.workflow.ErrorInfo
import io.botbat.camel.model.workflow.IntegrationRequest
import io.botbat.camel.model.workflow.IntegrationResponse
import io.botbat.camel.model.workflow.ResponseMetadata
import io.botbat.camel.model.workflow.ResponseStatus
import io.botbat.camel.services.ChannelRegistryService
import com.fasterxml.jackson.databind.ObjectMapper
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import org.apache.camel.Exchange
import org.apache.camel.LoggingLevel
import org.apache.camel.builder.RouteBuilder
import org.apache.camel.model.dataformat.JsonLibrary
import java.time.Instant
import java.util.Date
import java.util.UUID

@ApplicationScoped
class ChannelGatewayRoute : RouteBuilder() {

    @Inject
    lateinit var channelRegistryService: ChannelRegistryService

    @Inject
    lateinit var objectMapper: ObjectMapper

    override fun configure() {

        // =====================================================================
        // RabbitMQ consumer — deserializes and forwards to direct gateway
        // =====================================================================
        from(
            "rabbitmq:Camel-channel-gateway" +
                "?exchangeType=direct" +
                "&autoDelete=false" +
                "&durable=true" +
                "&queue=camel.channel.gateway" +
                "&routingKey=channel.gateway"
        )
            .routeId("channel-gateway-rabbitmq-consumer")
            .log(LoggingLevel.DEBUG, "io.botbat.camel.routes.ChannelGatewayRoute", "Received message from RabbitMQ channel-gateway queue")
            .unmarshal().json(JsonLibrary.Jackson, IntegrationRequest::class.java)
            .to("direct:channel-gateway")

        // =====================================================================
        // Main gateway — routes inbound vs outbound based on action field
        // =====================================================================
        from("direct:channel-gateway")
            .routeId("channel-gateway-main")
            .log(LoggingLevel.DEBUG, "io.botbat.camel.routes.ChannelGatewayRoute", "Channel gateway processing request: \${body}")
            .process { exchange ->
                val request = exchange.getIn().getBody(IntegrationRequest::class.java)
                exchange.setProperty("integrationRequest", request)
                exchange.getIn().setHeader("CamelRequestId", request.requestId)
                exchange.getIn().setHeader("CamelIntegrationName", request.integrationName)
                exchange.getIn().setHeader("channelAction", request.action)
            }
            .choice()
                .`when`(header("channelAction").isEqualTo("route-outbound"))
                    .to("direct:channel-outbound")
                .`when`(header("channelAction").isEqualTo("route-inbound"))
                    .to("direct:channel-inbound")
                .otherwise()
                    .log(LoggingLevel.WARN, "io.botbat.camel.routes.ChannelGatewayRoute", "Unknown channel action: \${header.channelAction}")
                    .process { exchange ->
                        val request = exchange.getProperty("integrationRequest", IntegrationRequest::class.java)
                        exchange.getIn().body = IntegrationResponse(
                            requestId = request?.requestId ?: "unknown",
                            integrationName = request?.integrationName ?: "channel-gateway",
                            status = ResponseStatus.FAILURE,
                            error = ErrorInfo(
                                code = "UNKNOWN_ACTION",
                                message = "Unsupported channel action: ${request?.action}",
                                retryable = false
                            ),
                            metadata = ResponseMetadata(
                                timestamp = Instant.now().toString()
                            )
                        )
                    }
            .end()

        // =====================================================================
        // Outbound — transform + send to provider endpoint
        // =====================================================================
        from("direct:channel-outbound")
            .routeId("channel-outbound")
            .log(LoggingLevel.DEBUG, "io.botbat.camel.routes.ChannelGatewayRoute", "Processing outbound channel message")
            .process { exchange ->
                val request = exchange.getProperty("integrationRequest", IntegrationRequest::class.java)
                    ?: throw IllegalStateException("No IntegrationRequest found in exchange properties")

                val payload = request.payload
                val channelTypeStr = payload["channelType"] as? String
                    ?: throw IllegalArgumentException("Missing channelType in payload")
                val channelType = ChannelType.valueOf(channelTypeStr)

                val config = channelRegistryService.getConfig(channelType)
                    ?: throw IllegalArgumentException("Unsupported channel type: $channelType")

                // Reconstruct the UnifiedOutboundMessage from the payload map
                val outboundMessage = objectMapper.convertValue(payload, UnifiedOutboundMessage::class.java)

                exchange.getIn().body = outboundMessage
                exchange.setProperty("channelType", channelType)
                exchange.setProperty("channelConfig", config)
                exchange.getIn().setHeader("channelType", channelType.name)
                exchange.getIn().setHeader("providerEndpoint", config.providerEndpoint)
            }
            .choice()
                .`when`(header("channelType").isEqualTo(ChannelType.WHATSAPP_DIRECT.name))
                    .to("bean:whatsAppTransformer")
                .`when`(header("channelType").isEqualTo(ChannelType.WHATSAPP_TWILIO.name))
                    .to("bean:twilioTransformer")
                .`when`(header("channelType").isEqualTo(ChannelType.TELEGRAM.name))
                    .to("bean:telegramTransformer")
                .`when`(header("channelType").isEqualTo(ChannelType.EMAIL.name))
                    .to("bean:emailTransformer")
                .`when`(header("channelType").isEqualTo(ChannelType.SMS.name))
                    .to("bean:smsTransformer")
                .`when`(header("channelType").isEqualTo(ChannelType.MESSENGER.name))
                    .to("bean:messengerTransformer")
                .otherwise()
                    .log(LoggingLevel.WARN, "io.botbat.camel.routes.ChannelGatewayRoute", "No transformer for channel type: \${header.channelType}")
                    .throwException(IllegalArgumentException("No transformer registered for channel type"))
            .end()
            .log(LoggingLevel.DEBUG, "io.botbat.camel.routes.ChannelGatewayRoute", "Sending transformed message to provider endpoint: \${header.providerEndpoint}")
            .toD("\${header.providerEndpoint}")
            .process { exchange ->
                val request = exchange.getProperty("integrationRequest", IntegrationRequest::class.java)
                val responseBody = exchange.getIn().body
                val statusCode = exchange.getIn().getHeader(Exchange.HTTP_RESPONSE_CODE, Int::class.java) ?: 200

                val success = statusCode in 200..299
                exchange.getIn().body = IntegrationResponse(
                    requestId = request?.requestId ?: "unknown",
                    integrationName = request?.integrationName ?: "channel-gateway",
                    status = if (success) ResponseStatus.SUCCESS else ResponseStatus.FAILURE,
                    result = mapOf(
                        "providerResponse" to responseBody,
                        "statusCode" to statusCode
                    ),
                    error = if (!success) ErrorInfo(
                        code = "PROVIDER_ERROR",
                        message = "Provider returned status code: $statusCode",
                        retryable = statusCode in 500..599
                    ) else null,
                    metadata = ResponseMetadata(
                        timestamp = Instant.now().toString()
                    )
                )
            }

        // =====================================================================
        // Inbound — normalize incoming message to UnifiedInboundMessage
        // =====================================================================
        from("direct:channel-inbound")
            .routeId("channel-inbound")
            .log(LoggingLevel.DEBUG, "io.botbat.camel.routes.ChannelGatewayRoute", "Processing inbound channel message")
            .process { exchange ->
                val request = exchange.getProperty("integrationRequest", IntegrationRequest::class.java)
                    ?: throw IllegalStateException("No IntegrationRequest found in exchange properties")

                val payload = request.payload
                val channelTypeStr = payload["channelType"] as? String ?: "WEB_CHAT"
                val channelType = ChannelType.valueOf(channelTypeStr)

                val inboundMessage = UnifiedInboundMessage(
                    messageId = payload["messageId"] as? String ?: UUID.randomUUID().toString(),
                    channelType = channelType,
                    channelUserId = payload["channelUserId"] as? String
                        ?: payload["from"] as? String
                        ?: "unknown",
                    sessionId = payload["sessionId"] as? String,
                    text = payload["text"] as? String
                        ?: payload["message"] as? String,
                    payload = payload["messagePayload"] as? Map<String, Any?>,
                    timestamp = Date(),
                    rawPayload = payload,
                    metadata = mapOf(
                        "organizationId" to request.organizationId,
                        "correlationId" to request.metadata?.correlationId
                    )
                )

                exchange.getIn().body = IntegrationResponse(
                    requestId = request.requestId,
                    integrationName = request.integrationName,
                    status = ResponseStatus.SUCCESS,
                    result = objectMapper.convertValue(inboundMessage, Map::class.java) as Map<String, Any?>,
                    metadata = ResponseMetadata(
                        timestamp = Instant.now().toString()
                    )
                )
            }
    }
}
