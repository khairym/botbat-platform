package io.botbat.camel.model.notification

import com.fasterxml.jackson.annotation.JsonIgnoreProperties

@JsonIgnoreProperties(ignoreUnknown = true)
data class NotificationRequest(
    val recipientId: String,
    val recipientEmail: String? = null,
    val recipientPhone: String? = null,
    val channels: List<String> = listOf("email"),
    val templateId: String? = null,
    val subject: String? = null,
    val body: String,
    val variables: Map<String, Any?> = emptyMap(),
    val priority: String = "normal",
    val organizationId: String
)
