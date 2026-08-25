package io.botbat.camel.transformers

import io.botbat.camel.model.workflow.IntegrationRequest
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Named
import org.apache.camel.Exchange
import org.apache.camel.Processor
import org.slf4j.LoggerFactory
import java.time.Instant

/**
 * Transforms CdpPipelineMessage event data (arriving as [IntegrationRequest] or
 * raw map) into the Apache Unomi `/eventcollector` JSON format.
 *
 * Supports all 14 CPaaS event types from the event type catalog and handles
 * both single events and batches (list of event payloads).
 *
 * Output format:
 * ```json
 * {
 *   "events": [{
 *     "eventType": "...",
 *     "scope": "...",
 *     "profileId": "...",
 *     "timeStamp": "...",
 *     "source": { "itemId": "...", "itemType": "...", "scope": "..." },
 *     "target": { "itemId": "...", "itemType": "...", "scope": "..." },
 *     "properties": { ... }
 *   }],
 *   "sessionId": "..."
 * }
 * ```
 *
 * The original [IntegrationRequest] (if present) is preserved as the exchange
 * property `CamelOriginalRequest`.
 */
@Named("unomiEventTransformer")
@ApplicationScoped
class UnomiEventTransformer : Processor {

    private val log = LoggerFactory.getLogger(UnomiEventTransformer::class.java)

    companion object {
        // Event types grouped by source module — used for default source/target inference
        private val CAMPAIGN_EVENTS = setOf(
            "campaign.sent", "campaign.delivered", "campaign.read",
            "campaign.failed", "campaign.bounced"
        )
        private val CONVERSATION_EVENTS = setOf(
            "conversation.started", "conversation.escalated",
            "conversation.resolved", "inbox.handoff_to_agent"
        )
        private val CONSENT_EVENTS = setOf("consent.updated")
        private val MESSAGE_EVENTS = setOf("message.received")
    }

    @Throws(Exception::class)
    override fun process(exchange: Exchange) {
        val body = exchange.getIn().body

        // Extract event data — may be a single event map, a CdpPipelineMessage
        // wrapper, an IntegrationRequest, or a list for batch processing.
        val rawData: Any? = when (body) {
            is IntegrationRequest -> {
                exchange.setProperty("CamelOriginalRequest", body)
                body.payload
            }
            is Map<*, *> -> body
            is List<*> -> body
            else -> throw IllegalArgumentException(
                "UnomiEventTransformer expects IntegrationRequest, Map, or List body, got ${body?.javaClass?.name}"
            )
        }

        val events = extractEventList(rawData)
        if (events.isEmpty()) {
            throw IllegalArgumentException("No events found in payload")
        }

        // Use the first event's profileId for the shared sessionId
        val firstProfileId = events.first()["profileId"] as? String
        val sessionId = events.first()["sessionId"] as? String ?: generateSessionId(firstProfileId)

        val transformedEvents = events.map { eventData -> transformSingleEvent(eventData, sessionId) }

        val collectorPayload = mapOf<String, Any?>(
            "events" to transformedEvents,
            "sessionId" to sessionId
        )

        log.info(
            "Transformed {} event(s), sessionId={}",
            transformedEvents.size, sessionId
        )

        exchange.getIn().body = collectorPayload
    }

    /**
     * Extracts a list of event data maps from the raw payload. Handles:
     * - CdpPipelineMessage wrapper (`payload.event`)
     * - Direct event map with `eventType`
     * - List of event maps (batch)
     * - List of CdpPipelineMessage wrappers (batch)
     */
    @Suppress("UNCHECKED_CAST")
    private fun extractEventList(rawData: Any?): List<Map<String, Any?>> {
        return when (rawData) {
            is List<*> -> rawData.mapNotNull { item ->
                when (item) {
                    is Map<*, *> -> unwrapEventFromMap(item as Map<String, Any?>)
                    else -> null
                }
            }
            is Map<*, *> -> {
                val map = rawData as Map<String, Any?>
                val unwrapped = unwrapEventFromMap(map)
                if (unwrapped != null) listOf(unwrapped) else emptyList()
            }
            else -> emptyList()
        }
    }

    /**
     * Unwraps a single event map. If the map is a CdpPipelineMessage wrapper
     * (has `payload.event`), extracts the inner event. Otherwise, treats it
     * as a direct event map (must have `eventType`).
     */
    @Suppress("UNCHECKED_CAST")
    private fun unwrapEventFromMap(map: Map<String, Any?>): Map<String, Any?>? {
        // CdpPipelineMessage format: { action, payload: { event: {...} }, metadata: {...} }
        val payload = map["payload"] as? Map<String, Any?>
        if (payload != null) {
            val event = payload["event"] as? Map<String, Any?>
            if (event != null) {
                // Merge metadata into event for scope/org resolution
                val metadata = map["metadata"] as? Map<String, Any?> ?: emptyMap()
                return event.toMutableMap().apply {
                    if (!containsKey("scope")) {
                        put("scope", metadata["organizationId"] ?: "botbat")
                    }
                    if (!containsKey("timestamp")) {
                        put("timestamp", metadata["timestamp"])
                    }
                }
            }
        }

        // Direct event map with eventType
        if (map.containsKey("eventType")) {
            return map
        }

        log.warn("Could not extract event from map with keys: {}", map.keys)
        return null
    }

    /**
     * Transforms a single event data map into the Unomi event format with
     * appropriate source/target inference based on event type.
     */
    @Suppress("UNCHECKED_CAST")
    private fun transformSingleEvent(eventData: Map<String, Any?>, sessionId: String): Map<String, Any?> {
        val eventType = eventData["eventType"] as? String
            ?: throw IllegalArgumentException("eventType is required in event payload")
        val scope = eventData["scope"] as? String ?: "botbat"
        val profileId = eventData["profileId"] as? String
        val timestamp = eventData["timestamp"] as? String ?: Instant.now().toString()

        val sourceData = eventData["source"] as? Map<String, Any?> ?: emptyMap()
        val targetData = eventData["target"] as? Map<String, Any?> ?: emptyMap()
        val properties = eventData["properties"] as? Map<String, Any?> ?: emptyMap()
        val contactIdentifiers = eventData["contactIdentifiers"] as? Map<String, Any?>

        // Infer source/target types based on event category if not explicitly provided
        val source = buildSource(eventType, sourceData, scope, properties)
        val target = buildTarget(eventType, targetData, scope, properties)

        // Build the Unomi event entry
        val event = mutableMapOf<String, Any?>(
            "eventType" to eventType,
            "scope" to scope,
            "source" to source,
            "target" to target,
            "properties" to properties,
            "timeStamp" to timestamp
        )

        if (profileId != null) {
            event["profileId"] = profileId
        } else if (contactIdentifiers != null && contactIdentifiers.isNotEmpty()) {
            // Store contact identifiers in properties for deferred resolution
            val enrichedProperties = properties.toMutableMap()
            enrichedProperties["contactIdentifiers"] = contactIdentifiers
            event["properties"] = enrichedProperties
            log.debug("Event {} has no profileId, storing contactIdentifiers for deferred resolution", eventType)
        }

        log.debug(
            "Transformed event: type={}, scope={}, profileId={}",
            eventType, scope, profileId
        )

        return event
    }

    /**
     * Builds the Unomi source item, inferring defaults from the event type:
     * - Campaign events → source type "campaign"
     * - Conversation events → source type "conversation"
     * - Others → source type "site" (platform-level)
     */
    private fun buildSource(
        eventType: String,
        sourceData: Map<String, Any?>,
        scope: String,
        properties: Map<String, Any?>
    ): Map<String, Any?> {
        val defaultItemType = when {
            eventType in CAMPAIGN_EVENTS -> "campaign"
            eventType in CONVERSATION_EVENTS -> "conversation"
            else -> "site"
        }
        val defaultItemId = when {
            eventType in CAMPAIGN_EVENTS -> properties["campaignId"] as? String ?: "botbat-campaign"
            eventType in CONVERSATION_EVENTS -> properties["conversationId"] as? String ?: "botbat-conversation"
            else -> "botbat-platform"
        }

        return mapOf(
            "itemId" to (sourceData["itemId"] ?: defaultItemId),
            "itemType" to (sourceData["itemType"] ?: defaultItemType),
            "scope" to (sourceData["scope"] ?: scope)
        )
    }

    /**
     * Builds the Unomi target item, inferring defaults from the event type:
     * - Campaign events → target type "message" (with messageId)
     * - Conversation events → target type "conversation"
     * - Message events → target type "message"
     * - Others → target type "page"
     */
    private fun buildTarget(
        eventType: String,
        targetData: Map<String, Any?>,
        scope: String,
        properties: Map<String, Any?>
    ): Map<String, Any?> {
        val defaultItemType = when {
            eventType in CAMPAIGN_EVENTS -> "message"
            eventType in CONVERSATION_EVENTS -> "conversation"
            eventType in MESSAGE_EVENTS -> "message"
            else -> "page"
        }
        val defaultItemId = when {
            eventType in CAMPAIGN_EVENTS -> properties["messageId"] as? String ?: ""
            eventType in CONVERSATION_EVENTS -> properties["conversationId"] as? String ?: ""
            eventType in MESSAGE_EVENTS -> properties["conversationId"] as? String ?: ""
            else -> ""
        }

        return mapOf(
            "itemId" to (targetData["itemId"] ?: defaultItemId),
            "itemType" to (targetData["itemType"] ?: defaultItemType),
            "scope" to (targetData["scope"] ?: scope)
        )
    }

    /**
     * Generates a session ID when one is not provided. Falls back to a random UUID.
     */
    private fun generateSessionId(profileId: String?): String {
        return if (profileId != null) {
            "session-${profileId}-${System.currentTimeMillis()}"
        } else {
            "session-${java.util.UUID.randomUUID()}"
        }
    }
}
