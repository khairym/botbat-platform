package io.botbat.camel.transformers

import io.botbat.camel.config.ChannelProviderConfig
import io.botbat.camel.model.messaging.UnifiedOutboundMessage
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import jakarta.inject.Named
import org.apache.camel.Exchange
import org.apache.camel.Processor

/**
 * Transforms a [UnifiedOutboundMessage] into Camel mail component headers and body.
 * Sets the To, Subject, From, and content type (text/html) headers for email dispatch.
 *
 * The message body is set as HTML content. Subject is derived from the rich content
 * header text or defaults to a generic subject line.
 */
@Named("emailTransformer")
@ApplicationScoped
class EmailTransformer : Processor {

    @Inject
    lateinit var channelProviderConfig: ChannelProviderConfig

    override fun process(exchange: Exchange) {
        val message = exchange.getIn().getBody(UnifiedOutboundMessage::class.java)
            ?: throw IllegalArgumentException("Exchange body is not a UnifiedOutboundMessage")

        val smtpConfig = channelProviderConfig.smtp()
        val fromAddress = smtpConfig.fromAddress()

        // Derive subject from rich content header or use a default
        val subject = message.richContent?.headerText ?: "Message from BotBat"

        // Set Camel mail headers
        exchange.getIn().setHeader("To", message.recipientId)
        exchange.getIn().setHeader("From", fromAddress)
        exchange.getIn().setHeader("Subject", subject)
        exchange.getIn().setHeader(Exchange.CONTENT_TYPE, "text/html; charset=UTF-8")

        // If media attachment is present, add as a header for the mail component
        val media = message.richContent?.media
        if (media != null) {
            exchange.getIn().setHeader("CamelMailAttachmentUrl", media.url)
            exchange.getIn().setHeader("CamelMailAttachmentName",
                media.caption ?: "attachment.${media.mimeType?.substringAfter("/") ?: "bin"}")
        }

        // Body is the HTML email content
        val htmlBody = message.text ?: ""
        exchange.getIn().body = htmlBody

        // Set the provider endpoint for the SMTP component
        val smtpEndpoint = buildSmtpEndpoint(smtpConfig)
        exchange.getIn().setHeader("providerEndpoint", smtpEndpoint)
    }

    private fun buildSmtpEndpoint(smtpConfig: ChannelProviderConfig.SmtpConfig): String {
        val host = smtpConfig.host()
        val port = smtpConfig.port()
        val username = smtpConfig.username().orElse("")
        val password = smtpConfig.password().orElse("")
        val starttls = smtpConfig.starttls()

        return buildString {
            append("smtp://$host:$port")
            append("?mail.smtp.starttls.enable=$starttls")
            if (username.isNotBlank()) {
                append("&username=$username")
            }
            if (password.isNotBlank()) {
                append("&password=$password")
            }
        }
    }
}
