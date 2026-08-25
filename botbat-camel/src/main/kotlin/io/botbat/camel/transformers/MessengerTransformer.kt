package io.botbat.camel.transformers

import io.botbat.camel.model.messaging.UnifiedOutboundMessage
import com.fasterxml.jackson.databind.ObjectMapper
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import jakarta.inject.Named
import org.apache.camel.Exchange
import org.apache.camel.Processor
import org.eclipse.microprofile.config.inject.ConfigProperty

/**
 * Transforms a [UnifiedOutboundMessage] into the Facebook Messenger Send API format.
 * Handles text, attachment (image/document), and template message types.
 *
 * Messenger Send API payload structure:
 * ```json
 * {
 *   "recipient": { "id": "..." },
 *   "messaging_type": "RESPONSE",
 *   "message": { "text": "..." }
 * }
 * ```
 */
@Named("messengerTransformer")
@ApplicationScoped
class MessengerTransformer : Processor {

    @Inject
    lateinit var objectMapper: ObjectMapper

    @ConfigProperty(name = "botbat.messenger.page-access-token", defaultValue = "")
    lateinit var pageAccessToken: String

    @ConfigProperty(name = "botbat.messenger.api-url", defaultValue = "https://graph.facebook.com/v19.0/me/messages")
    lateinit var messengerApiUrl: String

    override fun process(exchange: Exchange) {
        val message = exchange.getIn().getBody(UnifiedOutboundMessage::class.java)
            ?: throw IllegalArgumentException("Exchange body is not a UnifiedOutboundMessage")

        val payload = buildMessengerPayload(message)

        exchange.getIn().body = objectMapper.writeValueAsString(payload)

        // Set HTTP headers for Messenger Send API
        exchange.getIn().setHeader(Exchange.HTTP_METHOD, "POST")
        exchange.getIn().setHeader(Exchange.CONTENT_TYPE, "application/json")
        exchange.getIn().setHeader("providerEndpoint",
            "$messengerApiUrl?access_token=$pageAccessToken")
    }

    private fun buildMessengerPayload(message: UnifiedOutboundMessage): Map<String, Any?> {
        val base = mutableMapOf<String, Any?>(
            "recipient" to mapOf("id" to message.recipientId),
            "messaging_type" to "RESPONSE"
        )

        val richContent = message.richContent

        when {
            // Attachment message — image
            richContent?.media != null && richContent.media.type == "image" -> {
                base["message"] = mapOf(
                    "attachment" to mapOf(
                        "type" to "image",
                        "payload" to mapOf(
                            "url" to richContent.media.url,
                            "is_reusable" to true
                        )
                    )
                )
            }

            // Attachment message — file/document
            richContent?.media != null && richContent.media.type == "document" -> {
                base["message"] = mapOf(
                    "attachment" to mapOf(
                        "type" to "file",
                        "payload" to mapOf(
                            "url" to richContent.media.url,
                            "is_reusable" to true
                        )
                    )
                )
            }

            // Attachment message — video
            richContent?.media != null && richContent.media.type == "video" -> {
                base["message"] = mapOf(
                    "attachment" to mapOf(
                        "type" to "video",
                        "payload" to mapOf(
                            "url" to richContent.media.url,
                            "is_reusable" to true
                        )
                    )
                )
            }

            // Template message — buttons (Generic Template)
            richContent?.buttons != null && richContent.buttons.isNotEmpty() -> {
                base["message"] = mapOf(
                    "attachment" to mapOf(
                        "type" to "template",
                        "payload" to mapOf(
                            "template_type" to "button",
                            "text" to (message.text ?: ""),
                            "buttons" to richContent.buttons.take(3).map { button ->
                                mapOf(
                                    "type" to "postback",
                                    "title" to button.title,
                                    "payload" to (button.payload ?: button.id)
                                )
                            }
                        )
                    )
                )
            }

            // Quick replies
            richContent?.listItems != null && richContent.listItems.isNotEmpty() -> {
                base["message"] = mapOf(
                    "text" to (message.text ?: ""),
                    "quick_replies" to richContent.listItems.take(13).map { item ->
                        mapOf(
                            "content_type" to "text",
                            "title" to item.title,
                            "payload" to item.id
                        )
                    }
                )
            }

            // Default — plain text message
            else -> {
                base["message"] = mapOf("text" to (message.text ?: ""))
            }
        }

        return base
    }
}
