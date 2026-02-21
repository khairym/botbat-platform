package io.botbat.camel.processors

import io.quarkus.redis.datasource.RedisDataSource
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import org.apache.camel.Exchange
import org.apache.camel.Processor
import org.eclipse.microprofile.config.inject.ConfigProperty
import org.slf4j.LoggerFactory
import java.time.Instant

/**
 * Exception thrown when a rate limit is exceeded for a given channel and organization.
 */
class RateLimitExceededException(
    val channel: String,
    val organizationId: String,
    val retryAfterSeconds: Long
) : RuntimeException(
    "Rate limit exceeded for channel=$channel, orgId=$organizationId. Retry after ${retryAfterSeconds}s."
)

/**
 * Redis-based token bucket rate limiter implemented as a Camel Processor.
 *
 * For each incoming exchange, the processor checks a Redis key built from the channel type
 * and organization ID. The token bucket is stored as a Redis hash with fields:
 *   - tokens: the current number of available tokens
 *   - last_refill: epoch second of the last refill
 *
 * If tokens are available, one is consumed and the exchange proceeds.
 * If tokens are exhausted, a [RateLimitExceededException] is thrown.
 */
@ApplicationScoped
class RateLimiterProcessor : Processor {

    private val log = LoggerFactory.getLogger(RateLimiterProcessor::class.java)

    @Inject
    lateinit var redisDataSource: RedisDataSource

    @ConfigProperty(name = "botbat.rate-limit.default-max-requests", defaultValue = "100")
    var defaultMaxRequests: Int = 100

    @ConfigProperty(name = "botbat.rate-limit.default-window-seconds", defaultValue = "60")
    var defaultWindowSeconds: Long = 60

    @Throws(Exception::class)
    override fun process(exchange: Exchange) {
        val channel = exchange.getIn().getHeader("CamelChannelType", "default", String::class.java)
        val orgId = exchange.getIn().getHeader("CamelOrganizationId", "unknown", String::class.java)

        val key = "rate_limit:$channel:$orgId"
        val maxRequests = resolveMaxRequests(channel)
        val windowSeconds = defaultWindowSeconds

        val allowed = tryAcquireToken(key, maxRequests, windowSeconds)

        if (!allowed) {
            val retryAfter = computeRetryAfter(key, windowSeconds)
            log.warn("Rate limit exceeded for channel={}, orgId={}, retryAfter={}s", channel, orgId, retryAfter)
            throw RateLimitExceededException(channel, orgId, retryAfter)
        }

        exchange.getIn().setHeader("CamelRateLimitRemaining", getRemainingTokens(key))
        log.debug("Rate limit check passed for channel={}, orgId={}", channel, orgId)
    }

    /**
     * Attempts to acquire a token from the bucket. Uses Redis hash commands to
     * atomically refill tokens (if the window has elapsed) and decrement.
     *
     * This method is synchronized on the key's intern to provide thread safety
     * within a single JVM instance. For multi-instance deployments, a Redis Lua
     * script would be preferred.
     */
    private fun tryAcquireToken(key: String, maxRequests: Int, windowSeconds: Long): Boolean {
        val hashCommands = redisDataSource.hash(String::class.java, String::class.java, String::class.java)
        val now = Instant.now().epochSecond

        synchronized(key.intern()) {
            val existingTokens = hashCommands.hget(key, "tokens")
            val lastRefill = hashCommands.hget(key, "last_refill")

            var tokens: Int
            val lastRefillEpoch: Long

            if (existingTokens == null || lastRefill == null) {
                // First request — initialize the bucket
                tokens = maxRequests
                lastRefillEpoch = now
            } else {
                tokens = existingTokens.toInt()
                lastRefillEpoch = lastRefill.toLong()

                // Refill tokens if the window has elapsed
                val elapsed = now - lastRefillEpoch
                if (elapsed >= windowSeconds) {
                    val windowsElapsed = elapsed / windowSeconds
                    val refill = (windowsElapsed * maxRequests).toInt()
                    tokens = minOf(tokens + refill, maxRequests)
                    hashCommands.hset(key, "last_refill", (lastRefillEpoch + windowsElapsed * windowSeconds).toString())
                }
            }

            if (tokens <= 0) {
                return false
            }

            tokens -= 1
            hashCommands.hset(key, "tokens", tokens.toString())
            if (existingTokens == null) {
                hashCommands.hset(key, "last_refill", now.toString())
            }

            // Set TTL on the key to auto-expire stale buckets (2x window as safety margin)
            val keyCommands = redisDataSource.key()
            keyCommands.expire(key, (windowSeconds * 2))

            return true
        }
    }

    /**
     * Computes how many seconds the caller should wait before retrying.
     */
    private fun computeRetryAfter(key: String, windowSeconds: Long): Long {
        val hashCommands = redisDataSource.hash(String::class.java, String::class.java, String::class.java)
        val lastRefill = hashCommands.hget(key, "last_refill")?.toLongOrNull() ?: return windowSeconds
        val now = Instant.now().epochSecond
        val nextRefill = lastRefill + windowSeconds
        return maxOf(nextRefill - now, 1L)
    }

    /**
     * Returns the number of remaining tokens for observability headers.
     */
    private fun getRemainingTokens(key: String): Int {
        val hashCommands = redisDataSource.hash(String::class.java, String::class.java, String::class.java)
        return hashCommands.hget(key, "tokens")?.toIntOrNull() ?: 0
    }

    /**
     * Resolves the max requests per window for a given channel. Falls back to the
     * default if no channel-specific configuration is found.
     */
    private fun resolveMaxRequests(channel: String): Int {
        // Channel-specific limits can be extended via config properties.
        // For now, return the default.
        return defaultMaxRequests
    }
}
