package io.botbat.camel.transformers

import io.botbat.camel.config.ChannelProviderConfig
import io.botbat.camel.model.messaging.UnifiedOutboundMessage
import com.fasterxml.jackson.databind.ObjectMapper
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import jakarta.inject.Named
import org.apache.camel.Exchange
import org.apache.camel.Processor

/**
 * Transforms a [UnifiedOutboundMessage] into the WhatsApp Cloud API JSON format
 * and sets the required HTTP headers (Authorization, Content-Type).
 *
 * Supports text, template, image, and interactive (buttons/lists) message types.
 */
@Named("whatsAppTransformer")
@ApplicationScoped
class WhatsAppTransformer : Processor {

    @Inject
    lateinit var objectMapper: ObjectMapper

    @Inject
    lateinit var channelProviderConfig: ChannelProviderConfig

    override fun process(exchange: Exchange) {
        val message = exchange.getIn().getBody(UnifiedOutboundMessage::class.java)
            ?: throw IllegalArgumentException("Exchange body is not a UnifiedOutboundMessage")

        val whatsAppConfig = channelProviderConfig.whatsapp()
        val phoneNumberId = whatsAppConfig.phoneNumberId().orElse("")
        val accessToken = whatsAppConfig.accessToken().orElse("")

        val payload = buildWhatsAppPayload(message)

        exchange.getIn().body = objectMapper.writeValueAsString(payload)

        // Set HTTP headers for WhatsApp Cloud API
        exchange.getIn().setHeader(Exchange.HTTP_METHOD, "POST")
        exchange.getIn().setHeader(Exchange.CONTENT_TYPE, "application/json")
        exchange.getIn().setHeader("Authorization", "Bearer $accessToken")
        exchange.getIn().setHeader("providerEndpoint",
            "${whatsAppConfig.apiUrl()}/$phoneNumberId/messages")
    }

    private fun buildWhatsAppPayload(message: UnifiedOutboundMessage): Map<String, Any?> {
        val base = mutableMapOf<String, Any?>(
            "messaging_product" to "whatsapp",
            "to" to message.recipientId
        )

        val richContent = message.richContent

        return when {
            // Template message — identified by templateData in richContent header
            richContent?.headerText != null && richContent.headerText.startsWith("template:") -> {
                val templateName = richContent.headerText.removePrefix("template:")
                base["type"] = "template"
                base["template"] = mapOf(
                    "name" to templateName,
                    "language" to mapOf("code" to "en"),
                    "components" to buildTemplateComponents(message)
                )
                base
            }

            // Image message
            richContent?.media != null && richContent.media.type == "image" -> {
                base["type"] = "image"
                base["image"] = mutableMapOf<String, Any?>(
                    "link" to richContent.media.url
                ).apply {
                    if (richContent.media.caption != null) {
                        this["caption"] = richContent.media.caption
                    }
                }
                base
            }

            // Document message
            richContent?.media != null && richContent.media.type == "document" -> {
                base["type"] = "document"
                base["document"] = mutableMapOf<String, Any?>(
                    "link" to richContent.media.url
                ).apply {
                    if (richContent.media.caption != null) {
                        this["filename"] = richContent.media.caption
                    }
                }
                base
            }

            // Interactive message — buttons
            richContent?.buttons != null && richContent.buttons.isNotEmpty() -> {
                base["type"] = "interactive"
                base["interactive"] = mutableMapOf<String, Any?>(
                    "type" to "button",
                    "body" to mapOf("text" to (message.text ?: "")),
                    "action" to mapOf(
                        "buttons" to richContent.buttons.take(3).map { button ->
                            mapOf(
                                "type" to "reply",
                                "reply" to mapOf(
                                    "id" to button.id,
                                    "title" to button.title
                                )
                            )
                        }
                    )
                ).apply {
                    if (richContent.headerText != null) {
                        this["header"] = mapOf("type" to "text", "text" to richContent.headerText)
                    }
                    if (richContent.footerText != null) {
                        this["footer"] = mapOf("text" to richContent.footerText)
                    }
                }
                base
            }

            // Interactive message — list
            richContent?.listItems != null && richContent.listItems.isNotEmpty() -> {
                base["type"] = "interactive"
                base["interactive"] = mutableMapOf<String, Any?>(
                    "type" to "list",
                    "body" to mapOf("text" to (message.text ?: "")),
                    "action" to mapOf(
                        "button" to "Options",
                        "sections" to listOf(
                            mapOf(
                                "title" to "Choose an option",
                                "rows" to richContent.listItems.map { item ->
                                    mutableMapOf<String, Any?>(
                                        "id" to item.id,
                                        "title" to item.title
                                    ).apply {
                                        if (item.description != null) {
                                            this["description"] = item.description
                                        }
                                    }
                                }
                            )
                        )
                    )
                ).apply {
                    if (richContent.headerText != null) {
                        this["header"] = mapOf("type" to "text", "text" to richContent.headerText)
                    }
                    if (richContent.footerText != null) {
                        this["footer"] = mapOf("text" to richContent.footerText)
                    }
                }
                base
            }

            // Default — plain text message
            else -> {
                base["type"] = "text"
                base["text"] = mapOf("body" to (message.text ?: ""))
                base
            }
        }
    }

    private fun buildTemplateComponents(message: UnifiedOutboundMessage): List<Map<String, Any?>> {
        val components = mutableListOf<Map<String, Any?>>()

        // Body parameters from the text field (comma-separated for simplicity)
        if (message.text != null) {
            val parameters = message.text.split(",").map { it.trim() }.map { param ->
                mapOf("type" to "text", "text" to param)
            }
            if (parameters.isNotEmpty()) {
                components.add(mapOf(
                    "type" to "body",
                    "parameters" to parameters
                ))
            }
        }

        return components
    }
}
