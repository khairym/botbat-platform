package io.botbat.camel.processors

import io.botbat.camel.model.workflow.IntegrationRequest
import io.quarkus.redis.datasource.RedisDataSource
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import org.apache.camel.Exchange
import org.apache.camel.Processor
import org.slf4j.LoggerFactory

/**
 * Redis-based message deduplication processor.
 *
 * Checks whether a message with the same request ID has already been processed
 * within a 24-hour window. If a duplicate is detected, the exchange header
 * `CamelDuplicate` is set to `true` so downstream routes can skip processing.
 * Otherwise, the request ID is stored in Redis with a 24-hour TTL.
 *
 * The request ID is resolved from:
 *   1. The exchange header `CamelRequestId` (highest priority)
 *   2. The `requestId` field of an [IntegrationRequest] body
 */
@ApplicationScoped
class DeduplicationProcessor : Processor {

    private val log = LoggerFactory.getLogger(DeduplicationProcessor::class.java)

    @Inject
    lateinit var redisDataSource: RedisDataSource

    companion object {
        /** TTL for deduplication keys: 24 hours in seconds. */
        private const val DEDUP_TTL_SECONDS: Long = 86400

        /** Redis key prefix for deduplication entries. */
        private const val DEDUP_KEY_PREFIX = "dedup:"
    }

    @Throws(Exception::class)
    override fun process(exchange: Exchange) {
        val requestId = resolveRequestId(exchange)

        if (requestId.isNullOrBlank()) {
            log.warn("No requestId found for deduplication check on exchange [{}], skipping", exchange.exchangeId)
            exchange.getIn().setHeader("CamelDuplicate", false)
            return
        }

        val key = "$DEDUP_KEY_PREFIX$requestId"
        val isDuplicate = checkAndMark(key)

        exchange.getIn().setHeader("CamelDuplicate", isDuplicate)

        if (isDuplicate) {
            log.info("Duplicate message detected: requestId={}, exchange=[{}]", requestId, exchange.exchangeId)
        } else {
            log.debug("New message accepted: requestId={}, exchange=[{}]", requestId, exchange.exchangeId)
        }
    }

    /**
     * Resolves the request ID from the exchange header or body.
     */
    private fun resolveRequestId(exchange: Exchange): String? {
        // Priority 1: explicit header
        val headerRequestId = exchange.getIn().getHeader("CamelRequestId", String::class.java)
        if (!headerRequestId.isNullOrBlank()) {
            return headerRequestId
        }

        // Priority 2: IntegrationRequest body
        val body = exchange.getIn().body
        if (body is IntegrationRequest) {
            return body.requestId
        }

        return null
    }

    /**
     * Checks if the given key already exists in Redis. If it does not exist,
     * marks it with a 24-hour TTL and returns false (not a duplicate).
     * If it exists, returns true (duplicate).
     *
     * Uses Redis SETNX-equivalent semantics via the value commands to ensure
     * atomicity of the check-and-set operation.
     */
    private fun checkAndMark(key: String): Boolean {
        val valueCommands = redisDataSource.value(String::class.java, String::class.java)

        // setIfAbsent returns true if the key was set (i.e., it did not exist)
        val wasSet = valueCommands.setIfAbsent(key, "1")

        return if (wasSet) {
            // Key was newly created — set the TTL and indicate not a duplicate
            val keyCommands = redisDataSource.key()
            keyCommands.expire(key, DEDUP_TTL_SECONDS)
            false
        } else {
            // Key already existed — this is a duplicate
            true
        }
    }
}
