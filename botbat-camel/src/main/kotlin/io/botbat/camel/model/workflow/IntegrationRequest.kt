package io.botbat.camel.model.workflow

import com.fasterxml.jackson.annotation.JsonIgnoreProperties

@JsonIgnoreProperties(ignoreUnknown = true)
data class IntegrationRequest(
    val requestId: String,
    val integrationName: String,
    val action: String,
    val organizationId: String,
    val workflowExecutionId: String? = null,
    val payload: Map<String, Any?> = emptyMap(),
    val metadata: RequestMetadata? = null
)

data class RequestMetadata(
    val correlationId: String? = null,
    val timestamp: String? = null,
    val replyTo: String? = null
)
