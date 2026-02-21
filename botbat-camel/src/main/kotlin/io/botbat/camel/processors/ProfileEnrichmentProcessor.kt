package io.botbat.camel.processors

import io.botbat.camel.model.cdp.CdpProfile
import io.botbat.camel.model.workflow.IntegrationRequest
import io.botbat.camel.services.UnomiClientService
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import org.apache.camel.Exchange
import org.apache.camel.Processor
import org.slf4j.LoggerFactory

/**
 * Processor that enriches a CDP profile by merging new properties with the
 * existing profile stored in Apache Unomi.
 *
 * Expects the exchange body to be an [IntegrationRequest] whose payload contains:
 *   - `profileId` (String) -- the Unomi profile identifier
 *   - `properties` (Map<String, Any?>) -- new/updated properties to merge
 *
 * After processing, the exchange body is set to the enriched [CdpProfile] and
 * the original request is preserved as exchange property `CamelOriginalRequest`.
 */
@ApplicationScoped
class ProfileEnrichmentProcessor : Processor {

    private val log = LoggerFactory.getLogger(ProfileEnrichmentProcessor::class.java)

    @Inject
    lateinit var unomiClientService: UnomiClientService

    // In-memory deduplication cache: eventId → expiry timestamp (24h TTL)
    private val processedEventIds = LinkedHashMap<String, Long>(1000, 0.75f, true)
    private val deduplicationTtlMs = 24 * 60 * 60 * 1000L // 24 hours

    @Throws(Exception::class)
    override fun process(exchange: Exchange) {
        val request = exchange.getIn().body as IntegrationRequest
        exchange.setProperty("CamelOriginalRequest", request)

        val payload = request.payload
        val profileId = payload["profileId"] as? String
            ?: throw IllegalArgumentException("profileId is required for profile-enrich action")

        @Suppress("UNCHECKED_CAST")
        val newProperties = (payload["properties"] as? Map<String, Any?>) ?: emptyMap()

        // Idempotency: check eventId deduplication (FR-024)
        val eventId = newProperties["eventId"] as? String
            ?: payload["eventId"] as? String
        if (eventId != null && isDuplicate(eventId)) {
            log.info("Skipping duplicate profile-enrich for eventId [{}], profile [{}]", eventId, profileId)
            val existingProfile = unomiClientService.getProfile(profileId) ?: CdpProfile(
                itemId = profileId, itemType = "profile", properties = emptyMap(),
                systemProperties = emptyMap(), segments = emptyList(),
                scores = emptyMap(), consents = emptyMap()
            )
            exchange.getIn().body = existingProfile
            return
        }

        log.info("Enriching profile [{}] with {} new properties", profileId, newProperties.size)

        // Fetch the existing profile from Unomi (may be null for new profiles)
        val existingProfile = unomiClientService.getProfile(profileId)

        // Separate _increment operations from regular property updates
        @Suppress("UNCHECKED_CAST")
        val incrementOps = newProperties["_increment"] as? Map<String, Number> ?: emptyMap()
        val regularProps = newProperties.filterKeys { it != "_increment" && it != "eventId" }

        // Merge: existing properties as base, new properties overwrite
        val mergedProperties = if (existingProfile != null) {
            existingProfile.properties.toMutableMap().apply {
                putAll(regularProps)
                // Apply increment operations: read current value and add
                for ((key, delta) in incrementOps) {
                    val current = (this[key] as? Number)?.toLong() ?: 0L
                    this[key] = current + delta.toLong()
                }
            }
        } else {
            regularProps.toMutableMap().apply {
                for ((key, delta) in incrementOps) {
                    this[key] = delta.toLong()
                }
            }
        }

        // Build the updated profile
        val updatedProfile = CdpProfile(
            itemId = profileId,
            itemType = existingProfile?.itemType ?: "profile",
            version = existingProfile?.version,
            properties = mergedProperties,
            systemProperties = existingProfile?.systemProperties ?: emptyMap(),
            segments = existingProfile?.segments ?: emptyList(),
            scores = existingProfile?.scores ?: emptyMap(),
            consents = existingProfile?.consents ?: emptyMap(),
            mergedWith = existingProfile?.mergedWith
        )

        // Upsert the enriched profile back to Unomi
        val result = unomiClientService.upsertProfile(updatedProfile)

        // Mark eventId as processed
        if (eventId != null) {
            markProcessed(eventId)
        }

        if (result != null) {
            log.info("Profile [{}] enriched successfully", profileId)
            exchange.getIn().body = result
        } else {
            log.warn("Profile [{}] upsert returned null, using local copy", profileId)
            exchange.getIn().body = updatedProfile
        }
    }

    /**
     * Check if an eventId has already been processed (deduplication).
     * Also evicts expired entries.
     */
    @Synchronized
    private fun isDuplicate(eventId: String): Boolean {
        evictExpired()
        return processedEventIds.containsKey(eventId)
    }

    /**
     * Mark an eventId as processed with a 24h TTL.
     */
    @Synchronized
    private fun markProcessed(eventId: String) {
        processedEventIds[eventId] = System.currentTimeMillis() + deduplicationTtlMs
        // Cap the cache size to prevent unbounded growth
        if (processedEventIds.size > 50_000) {
            val iterator = processedEventIds.entries.iterator()
            while (processedEventIds.size > 40_000 && iterator.hasNext()) {
                iterator.next()
                iterator.remove()
            }
        }
    }

    /**
     * Remove expired entries from the deduplication cache.
     */
    private fun evictExpired() {
        val now = System.currentTimeMillis()
        processedEventIds.entries.removeIf { it.value < now }
    }
}
