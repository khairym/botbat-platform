package io.botbat.camel.model.cdp

import com.fasterxml.jackson.annotation.JsonIgnoreProperties

@JsonIgnoreProperties(ignoreUnknown = true)
data class CdpProfile(
    val itemId: String? = null,
    val itemType: String = "profile",
    val version: Long? = null,
    val properties: Map<String, Any?> = emptyMap(),
    val systemProperties: Map<String, Any?> = emptyMap(),
    val segments: List<String> = emptyList(),
    val scores: Map<String, Any?> = emptyMap(),
    val consents: Map<String, Any?> = emptyMap(),
    val mergedWith: String? = null
)
