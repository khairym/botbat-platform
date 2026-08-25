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
 * Transforms a [UnifiedOutboundMessage] into Telegram Bot API format.
 * Handles text, photo, and document message types.
 *
 * Sets the Telegram bot token in the URL path for API authentication.
 */
@Named("telegramTransformer")
@ApplicationScoped
class TelegramTransformer : Processor {

    @Inject
    lateinit var objectMapper: ObjectMapper

    @ConfigProperty(name = "botbat.telegram.bot-token", defaultValue = "")
    lateinit var botToken: String

    @ConfigProperty(name = "botbat.telegram.api-url", defaultValue = "https://api.telegram.org")
    lateinit var telegramApiUrl: String

    override fun process(exchange: Exchange) {
        val message = exchange.getIn().getBody(UnifiedOutboundMessage::class.java)
            ?: throw IllegalArgumentException("Exchange body is not a UnifiedOutboundMessage")

        val richContent = message.richContent

        when {
            // Photo message
            richContent?.media != null && richContent.media.type == "image" -> {
                val payload = mutableMapOf<String, Any?>(
                    "chat_id" to message.recipientId,
                    "photo" to richContent.media.url
                )
                if (richContent.media.caption != null) {
                    payload["caption"] = richContent.media.caption
                    payload["parse_mode"] = "HTML"
                }
                exchange.getIn().body = objectMapper.writeValueAsString(payload)
                exchange.getIn().setHeader("providerEndpoint",
                    "$telegramApiUrl/bot$botToken/sendPhoto")
            }

            // Document message
            richContent?.media != null && richContent.media.type == "document" -> {
                val payload = mutableMapOf<String, Any?>(
                    "chat_id" to message.recipientId,
                    "document" to richContent.media.url
                )
                if (richContent.media.caption != null) {
                    payload["caption"] = richContent.media.caption
                    payload["parse_mode"] = "HTML"
                }
                exchange.getIn().body = objectMapper.writeValueAsString(payload)
                exchange.getIn().setHeader("providerEndpoint",
                    "$telegramApiUrl/bot$botToken/sendDocument")
            }

            // Default — text message
            else -> {
                val payload = mapOf<String, Any?>(
                    "chat_id" to message.recipientId,
                    "text" to (message.text ?: ""),
                    "parse_mode" to "HTML"
                )
                exchange.getIn().body = objectMapper.writeValueAsString(payload)
                exchange.getIn().setHeader("providerEndpoint",
                    "$telegramApiUrl/bot$botToken/sendMessage")
            }
        }

        // Set common HTTP headers
        exchange.getIn().setHeader(Exchange.HTTP_METHOD, "POST")
        exchange.getIn().setHeader(Exchange.CONTENT_TYPE, "application/json")
    }
}
