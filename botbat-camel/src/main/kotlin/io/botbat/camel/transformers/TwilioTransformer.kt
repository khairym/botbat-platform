package io.botbat.camel.transformers

import io.botbat.camel.config.ChannelProviderConfig
import io.botbat.camel.model.messaging.ChannelType
import io.botbat.camel.model.messaging.UnifiedOutboundMessage
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import jakarta.inject.Named
import org.apache.camel.Exchange
import org.apache.camel.Processor
import java.net.URLEncoder
import java.nio.charset.StandardCharsets
import java.util.Base64

/**
 * Transforms a [UnifiedOutboundMessage] into Twilio API format (form-encoded).
 * Handles both SMS and WhatsApp-via-Twilio channels.
 *
 * Sets HTTP headers for Twilio API including Basic Auth (AccountSid:AuthToken).
 */
@Named("twilioTransformer")
@ApplicationScoped
class TwilioTransformer : Processor {

    @Inject
    lateinit var channelProviderConfig: ChannelProviderConfig

    override fun process(exchange: Exchange) {
        val message = exchange.getIn().getBody(UnifiedOutboundMessage::class.java)
            ?: throw IllegalArgumentException("Exchange body is not a UnifiedOutboundMessage")

        val twilioConfig = channelProviderConfig.twilio()
        val accountSid = twilioConfig.accountSid().orElse("")
        val authToken = twilioConfig.authToken().orElse("")
        val fromNumber = twilioConfig.fromNumber().orElse("")

        // Determine the recipient format based on channel type
        val to = if (message.channelType == ChannelType.WHATSAPP_TWILIO) {
            "whatsapp:${message.recipientId}"
        } else {
            message.recipientId
        }

        val from = if (message.channelType == ChannelType.WHATSAPP_TWILIO) {
            "whatsapp:$fromNumber"
        } else {
            fromNumber
        }

        // Build form-encoded body
        val formParams = mutableListOf<String>()
        formParams.add("To=${urlEncode(to)}")
        formParams.add("From=${urlEncode(from)}")
        formParams.add("Body=${urlEncode(message.text ?: "")}")

        // Add MediaUrl if rich content contains media
        val mediaUrl = message.richContent?.media?.url
        if (mediaUrl != null) {
            formParams.add("MediaUrl=${urlEncode(mediaUrl)}")
        }

        exchange.getIn().body = formParams.joinToString("&")

        // Set HTTP headers for Twilio API
        exchange.getIn().setHeader(Exchange.HTTP_METHOD, "POST")
        exchange.getIn().setHeader(Exchange.CONTENT_TYPE, "application/x-www-form-urlencoded")

        // Basic Auth: Base64(AccountSid:AuthToken)
        val credentials = Base64.getEncoder().encodeToString("$accountSid:$authToken".toByteArray())
        exchange.getIn().setHeader("Authorization", "Basic $credentials")

        // Set the provider endpoint to the Twilio Messages API
        exchange.getIn().setHeader("providerEndpoint",
            "${twilioConfig.apiUrl()}/Accounts/$accountSid/Messages.json")
    }

    private fun urlEncode(value: String): String =
        URLEncoder.encode(value, StandardCharsets.UTF_8)
}
