package io.botbat.camel.model.cdp

import com.fasterxml.jackson.annotation.JsonIgnoreProperties

@JsonIgnoreProperties(ignoreUnknown = true)
data class CdpEvent(
    val eventType: String,
    val scope: String? = null,
    val profileId: String? = null,
    val sessionId: String? = null,
    val properties: Map<String, Any?> = emptyMap(),
    val source: CdpEventItem? = null,
    val target: CdpEventItem? = null
)

data class CdpEventItem(
    val itemId: String,
    val itemType: String,
    val scope: String? = null,
    val properties: Map<String, Any?> = emptyMap()
)
