package io.botbat.camel.model.file

import com.fasterxml.jackson.annotation.JsonIgnoreProperties

@JsonIgnoreProperties(ignoreUnknown = true)
data class FileImportRequest(
    val fileUrl: String,
    val fileType: FileType,
    val campaignId: String? = null,
    val organizationId: String,
    val mappings: Map<String, String> = emptyMap(),
    val skipHeader: Boolean = true
)

enum class FileType { CSV, JSON }

data class ContactRecord(
    val firstName: String? = null,
    val lastName: String? = null,
    val email: String? = null,
    val phone: String? = null,
    val properties: Map<String, Any?> = emptyMap(),
    val valid: Boolean = true,
    val validationErrors: List<String> = emptyList()
)
