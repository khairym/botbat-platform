package io.botbat.camel.model.workflow

import com.fasterxml.jackson.annotation.JsonIgnoreProperties

@JsonIgnoreProperties(ignoreUnknown = true)
data class IntegrationResponse(
    val requestId: String,
    val integrationName: String,
    val status: ResponseStatus,
    val result: Map<String, Any?>? = null,
    val error: ErrorInfo? = null,
    val metadata: ResponseMetadata? = null
)

enum class ResponseStatus { SUCCESS, FAILURE, PARTIAL }

data class ErrorInfo(
    val code: String,
    val message: String,
    val retryable: Boolean = false
)

data class ResponseMetadata(
    val processingTimeMs: Long? = null,
    val timestamp: String? = null
)
