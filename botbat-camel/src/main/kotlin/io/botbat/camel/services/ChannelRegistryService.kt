package io.botbat.camel.services

import io.botbat.camel.model.messaging.ChannelType
import jakarta.enterprise.context.ApplicationScoped

@ApplicationScoped
class ChannelRegistryService {

    data class ChannelConfig(
        val channelType: ChannelType,
        val transformerBean: String,
        val providerEndpoint: String,
        val enabled: Boolean = true
    )

    private val registry = mapOf(
        ChannelType.WHATSAPP_DIRECT to ChannelConfig(
            channelType = ChannelType.WHATSAPP_DIRECT,
            transformerBean = "whatsAppTransformer",
            providerEndpoint = "https4://graph.facebook.com/v19.0"
        ),
        ChannelType.WHATSAPP_TWILIO to ChannelConfig(
            channelType = ChannelType.WHATSAPP_TWILIO,
            transformerBean = "twilioTransformer",
            providerEndpoint = "https4://api.twilio.com/2010-04-01"
        ),
        ChannelType.TELEGRAM to ChannelConfig(
            channelType = ChannelType.TELEGRAM,
            transformerBean = "telegramTransformer",
            providerEndpoint = "https4://api.telegram.org"
        ),
        ChannelType.EMAIL to ChannelConfig(
            channelType = ChannelType.EMAIL,
            transformerBean = "emailTransformer",
            providerEndpoint = "smtp://{{botbat.smtp.host}}:{{botbat.smtp.port}}"
        ),
        ChannelType.SMS to ChannelConfig(
            channelType = ChannelType.SMS,
            transformerBean = "smsTransformer",
            providerEndpoint = "https4://api.twilio.com/2010-04-01"
        ),
        ChannelType.MESSENGER to ChannelConfig(
            channelType = ChannelType.MESSENGER,
            transformerBean = "messengerTransformer",
            providerEndpoint = "https4://graph.facebook.com/v19.0/me/messages"
        )
    )

    fun getConfig(channelType: ChannelType): ChannelConfig? = registry[channelType]

    fun getSupportedChannels(): List<ChannelType> = registry.keys.toList()
}
