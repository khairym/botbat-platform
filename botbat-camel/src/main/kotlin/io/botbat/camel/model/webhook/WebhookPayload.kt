package io.botbat.camel.model.webhook

import com.fasterxml.jackson.annotation.JsonIgnoreProperties

@JsonIgnoreProperties(ignoreUnknown = true)
data class WebhookPayload(
    val provider: String,
    val eventType: String? = null,
    val rawBody: String,
    val headers: Map<String, String> = emptyMap(),
    val signature: String? = null,
    val timestamp: Long = System.currentTimeMillis()
)
