package io.botbat.camel.model.cdp

import com.fasterxml.jackson.annotation.JsonIgnoreProperties

@JsonIgnoreProperties(ignoreUnknown = true)
data class CdpSegment(
    val itemId: String? = null,
    val itemType: String = "segment",
    val metadata: SegmentMetadata? = null,
    val condition: Map<String, Any?> = emptyMap()
)

data class SegmentMetadata(
    val id: String,
    val name: String,
    val description: String? = null,
    val scope: String? = null,
    val enabled: Boolean = true
)
