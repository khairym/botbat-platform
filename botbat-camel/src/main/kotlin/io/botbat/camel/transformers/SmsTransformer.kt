package io.botbat.camel.transformers

import io.botbat.camel.config.ChannelProviderConfig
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
 * Transforms a [UnifiedOutboundMessage] into SMS-only form-encoded params for the
 * Twilio API. Unlike [TwilioTransformer], this transformer is specifically for
 * plain SMS (no media attachments).
 *
 * Sets To, From, Body as form params and Twilio Basic Auth headers.
 */
@Named("smsTransformer")
@ApplicationScoped
class SmsTransformer : Processor {

    @Inject
    lateinit var channelProviderConfig: ChannelProviderConfig

    override fun process(exchange: Exchange) {
        val message = exchange.getIn().getBody(UnifiedOutboundMessage::class.java)
            ?: throw IllegalArgumentException("Exchange body is not a UnifiedOutboundMessage")

        val twilioConfig = channelProviderConfig.twilio()
        val accountSid = twilioConfig.accountSid().orElse("")
        val authToken = twilioConfig.authToken().orElse("")
        val fromNumber = twilioConfig.fromNumber().orElse("")

        // Build form-encoded body — SMS only, no MediaUrl
        val formParams = listOf(
            "To=${urlEncode(message.recipientId)}",
            "From=${urlEncode(fromNumber)}",
            "Body=${urlEncode(message.text ?: "")}"
        )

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
