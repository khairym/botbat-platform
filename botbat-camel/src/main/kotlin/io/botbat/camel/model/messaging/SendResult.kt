package io.botbat.camel.model.messaging

data class SendResult(
    val success: Boolean,
    val messageId: String? = null,
    val providerMessageId: String? = null,
    val error: String? = null,
    val timestamp: Long = System.currentTimeMillis()
)
