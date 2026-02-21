package io.botbat.camel.model.campaign

import com.fasterxml.jackson.annotation.JsonIgnoreProperties

@JsonIgnoreProperties(ignoreUnknown = true)
data class CampaignMessageBatch(
    val batchId: String,
    val campaignId: String,
    val executionId: String,
    val organizationId: String,
    val batchNumber: Int,
    val totalBatches: Int,
    val messages: List<CampaignMessage>,
    val createdAt: Long
)

@JsonIgnoreProperties(ignoreUnknown = true)
data class CampaignMessage(
    val messageId: String,
    val campaignId: String,
    val contactId: String,
    val phone: String? = null,
    val email: String? = null,
    val channelType: String,
    val channelId: String? = null,
    val messageContent: String? = null,
    val variables: Map<String, Any?> = emptyMap(),
    val templateData: Map<String, Any?>? = null,
    val metadata: Map<String, Any?>? = null
)
