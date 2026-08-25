package io.botbat.camel.model.campaign

data class CampaignBatchResult(
    val batchId: String,
    val campaignId: String,
    val executionId: String,
    val totalMessages: Int,
    val successCount: Int,
    val failureCount: Int,
    val results: List<MessageDeliveryResult>
)

data class MessageDeliveryResult(
    val messageId: String,
    val contactId: String,
    val status: MessageDeliveryStatus,
    val providerMessageId: String? = null,
    val error: String? = null,
    val sentAt: Long? = null
)

enum class MessageDeliveryStatus {
    PENDING, SENT, DELIVERED, FAILED, BOUNCED, REJECTED
}
