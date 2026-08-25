package io.botbat.camel.model.messaging

import com.fasterxml.jackson.annotation.JsonIgnoreProperties

@JsonIgnoreProperties(ignoreUnknown = true)
data class UnifiedOutboundMessage(
    val messageId: String,
    val channelType: ChannelType,
    val sessionId: String,
    val recipientId: String,
    val text: String? = null,
    val richContent: RichContent? = null
)

@JsonIgnoreProperties(ignoreUnknown = true)
data class RichContent(
    val buttons: List<Button>? = null,
    val listItems: List<ListItem>? = null,
    val media: MediaContent? = null,
    val location: LocationContent? = null,
    val headerText: String? = null,
    val footerText: String? = null
)

data class Button(val id: String, val title: String, val payload: String? = null)
data class ListItem(val id: String, val title: String, val description: String? = null)
data class MediaContent(val type: String, val url: String, val caption: String? = null, val mimeType: String? = null)
data class LocationContent(val latitude: Double, val longitude: Double, val name: String? = null)
