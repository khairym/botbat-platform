package io.botbat.camel.model.messaging

import com.fasterxml.jackson.annotation.JsonIgnoreProperties
import java.util.Date

@JsonIgnoreProperties(ignoreUnknown = true)
data class UnifiedInboundMessage(
    val messageId: String,
    val channelType: ChannelType,
    val channelUserId: String,
    val sessionId: String? = null,
    val text: String? = null,
    val payload: Map<String, Any?>? = null,
    val timestamp: Date = Date(),
    val rawPayload: Any? = null,
    val metadata: Map<String, Any?>? = null
)
