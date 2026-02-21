package io.botbat.camel.processors

import jakarta.enterprise.context.ApplicationScoped
import org.apache.camel.Exchange
import org.apache.camel.Processor
import org.eclipse.microprofile.config.inject.ConfigProperty
import org.slf4j.LoggerFactory
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/**
 * Exception thrown when webhook signature verification fails.
 */
class WebhookSignatureException(
    val provider: String,
    message: String
) : RuntimeException("Webhook signature verification failed for provider=$provider: $message")

/**
 * Camel Processor that validates webhook signatures for various providers.
 *
 * Reads the provider from the exchange header `CamelWebhookProvider` and the
 * raw body from the exchange body. Signature values are resolved from
 * provider-specific headers or from the `CamelWebhookSignature` header as a
 * fallback.
 *
 * Supported providers:
 *   - WhatsApp / Meta: HMAC-SHA256 with app secret, compared to X-Hub-Signature-256
 *   - Twilio: HMAC-SHA1 of URL + sorted params, compared to X-Twilio-Signature
 *   - Telegram: Token-based SHA-256 hash verification
 *   - Stripe: HMAC-SHA256 with webhook secret, compared to Stripe-Signature (t=...,v1=...)
 *   - Generic / unknown: validation is skipped
 *
 * On success the header `CamelWebhookVerified` is set to `true`.
 * On failure a [WebhookSignatureException] is thrown.
 */
@ApplicationScoped
class WebhookSignatureProcessor : Processor {

    private val log = LoggerFactory.getLogger(WebhookSignatureProcessor::class.java)

    @ConfigProperty(name = "botbat.webhook.whatsapp-app-secret", defaultValue = "")
    lateinit var whatsappAppSecret: String

    @ConfigProperty(name = "botbat.webhook.twilio-auth-token", defaultValue = "")
    lateinit var twilioAuthToken: String

    @ConfigProperty(name = "botbat.webhook.telegram-bot-token", defaultValue = "")
    lateinit var telegramBotToken: String

    @ConfigProperty(name = "botbat.webhook.stripe-webhook-secret", defaultValue = "")
    lateinit var stripeWebhookSecret: String

    @ConfigProperty(name = "botbat.webhook.twilio-webhook-url", defaultValue = "")
    lateinit var twilioWebhookUrl: String

    /** Tolerance window for Stripe timestamp verification (5 minutes). */
    companion object {
        private const val STRIPE_TOLERANCE_SECONDS: Long = 300
    }

    @Throws(Exception::class)
    override fun process(exchange: Exchange) {
        val provider = exchange.getIn().getHeader("CamelWebhookProvider", "generic", String::class.java)
        val rawBody = exchange.getIn().getBody(String::class.java) ?: ""

        log.debug("Verifying webhook signature for provider={}, exchange=[{}]", provider, exchange.exchangeId)

        when (provider.lowercase()) {
            "whatsapp", "meta" -> verifyWhatsApp(exchange, rawBody)
            "twilio" -> verifyTwilio(exchange, rawBody)
            "telegram" -> verifyTelegram(exchange, rawBody)
            "stripe" -> verifyStripe(exchange, rawBody)
            else -> {
                log.debug("No signature validation configured for provider={}, skipping", provider)
            }
        }

        exchange.getIn().setHeader("CamelWebhookVerified", true)
        log.debug("Webhook signature verified for provider={}, exchange=[{}]", provider, exchange.exchangeId)
    }

    // -------------------------------------------------------------------------
    // WhatsApp / Meta — HMAC-SHA256 with app secret
    // -------------------------------------------------------------------------

    private fun verifyWhatsApp(exchange: Exchange, rawBody: String) {
        if (whatsappAppSecret.isBlank()) {
            log.warn("WhatsApp app secret is not configured; skipping signature verification")
            return
        }

        val signature = exchange.getIn().getHeader("X-Hub-Signature-256", String::class.java)
            ?: exchange.getIn().getHeader("CamelWebhookSignature", String::class.java)
            ?: throw WebhookSignatureException("whatsapp", "Missing X-Hub-Signature-256 header")

        // The header value is typically "sha256=<hex>"
        val expectedHex = signature.removePrefix("sha256=")
        val computedHex = hmacHex("HmacSHA256", whatsappAppSecret, rawBody)

        if (!secureCompare(expectedHex, computedHex)) {
            throw WebhookSignatureException("whatsapp", "HMAC-SHA256 signature mismatch")
        }
    }

    // -------------------------------------------------------------------------
    // Twilio — HMAC-SHA1 of URL + sorted params
    // -------------------------------------------------------------------------

    private fun verifyTwilio(exchange: Exchange, rawBody: String) {
        if (twilioAuthToken.isBlank()) {
            log.warn("Twilio auth token is not configured; skipping signature verification")
            return
        }

        val signature = exchange.getIn().getHeader("X-Twilio-Signature", String::class.java)
            ?: exchange.getIn().getHeader("CamelWebhookSignature", String::class.java)
            ?: throw WebhookSignatureException("twilio", "Missing X-Twilio-Signature header")

        // Build the data string: URL + sorted post parameters
        val url = twilioWebhookUrl.ifBlank {
            exchange.getIn().getHeader("CamelHttpUrl", "", String::class.java)
        }

        val dataString = buildTwilioDataString(url, rawBody)
        val computedSignature = hmacBase64("HmacSHA1", twilioAuthToken, dataString)

        if (!secureCompare(signature, computedSignature)) {
            throw WebhookSignatureException("twilio", "HMAC-SHA1 signature mismatch")
        }
    }

    /**
     * Builds the Twilio signature data string by appending the URL with sorted
     * key-value pairs from the URL-encoded POST body.
     */
    private fun buildTwilioDataString(url: String, body: String): String {
        val sb = StringBuilder(url)
        if (body.isNotBlank()) {
            val params = body.split("&")
                .map { it.split("=", limit = 2) }
                .filter { it.size == 2 }
                .map { java.net.URLDecoder.decode(it[0], "UTF-8") to java.net.URLDecoder.decode(it[1], "UTF-8") }
                .sortedBy { it.first }

            for ((key, value) in params) {
                sb.append(key).append(value)
            }
        }
        return sb.toString()
    }

    // -------------------------------------------------------------------------
    // Telegram — SHA-256 hash of token as secret key
    // -------------------------------------------------------------------------

    private fun verifyTelegram(exchange: Exchange, rawBody: String) {
        if (telegramBotToken.isBlank()) {
            log.warn("Telegram bot token is not configured; skipping signature verification")
            return
        }

        val signature = exchange.getIn().getHeader("X-Telegram-Bot-Api-Secret-Token", String::class.java)
            ?: exchange.getIn().getHeader("CamelWebhookSignature", String::class.java)
            ?: throw WebhookSignatureException("telegram", "Missing Telegram secret token header")

        // Telegram webhook verification uses a secret_token set during setWebhook.
        // The bot API sends this token in the X-Telegram-Bot-Api-Secret-Token header.
        // We derive our expected token as HMAC-SHA256(bot_token, "webhook") hex digest.
        val secretKey = java.security.MessageDigest.getInstance("SHA-256")
            .digest(telegramBotToken.toByteArray())
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(secretKey, "HmacSHA256"))
        val expectedToken = mac.doFinal("webhook".toByteArray()).toHexString()

        if (!secureCompare(signature, expectedToken)) {
            throw WebhookSignatureException("telegram", "Telegram secret token mismatch")
        }
    }

    // -------------------------------------------------------------------------
    // Stripe — HMAC-SHA256 with webhook secret, Stripe-Signature header
    // -------------------------------------------------------------------------

    private fun verifyStripe(exchange: Exchange, rawBody: String) {
        if (stripeWebhookSecret.isBlank()) {
            log.warn("Stripe webhook secret is not configured; skipping signature verification")
            return
        }

        val signatureHeader = exchange.getIn().getHeader("Stripe-Signature", String::class.java)
            ?: exchange.getIn().getHeader("CamelWebhookSignature", String::class.java)
            ?: throw WebhookSignatureException("stripe", "Missing Stripe-Signature header")

        // Parse the Stripe-Signature header: t=<timestamp>,v1=<signature>[,v1=<signature>...]
        val elements = signatureHeader.split(",").associate { element ->
            val parts = element.split("=", limit = 2)
            if (parts.size == 2) parts[0].trim() to parts[1].trim() else parts[0].trim() to ""
        }

        val timestamp = elements["t"]
            ?: throw WebhookSignatureException("stripe", "Missing timestamp (t) in Stripe-Signature header")
        val expectedSignature = elements["v1"]
            ?: throw WebhookSignatureException("stripe", "Missing signature (v1) in Stripe-Signature header")

        // Verify timestamp is within tolerance
        val timestampSeconds = timestamp.toLongOrNull()
            ?: throw WebhookSignatureException("stripe", "Invalid timestamp in Stripe-Signature header")
        val now = System.currentTimeMillis() / 1000
        if (Math.abs(now - timestampSeconds) > STRIPE_TOLERANCE_SECONDS) {
            throw WebhookSignatureException("stripe", "Stripe webhook timestamp outside tolerance window")
        }

        // Compute the expected signature: HMAC-SHA256(secret, timestamp + "." + rawBody)
        val signedPayload = "$timestamp.$rawBody"
        val computedHex = hmacHex("HmacSHA256", stripeWebhookSecret, signedPayload)

        if (!secureCompare(expectedSignature, computedHex)) {
            throw WebhookSignatureException("stripe", "HMAC-SHA256 signature mismatch")
        }
    }

    // -------------------------------------------------------------------------
    // Utility methods
    // -------------------------------------------------------------------------

    /**
     * Computes an HMAC digest and returns the result as a lowercase hex string.
     */
    private fun hmacHex(algorithm: String, secret: String, data: String): String {
        val mac = Mac.getInstance(algorithm)
        mac.init(SecretKeySpec(secret.toByteArray(), algorithm))
        return mac.doFinal(data.toByteArray()).toHexString()
    }

    /**
     * Computes an HMAC digest and returns the result as a Base64-encoded string.
     */
    private fun hmacBase64(algorithm: String, secret: String, data: String): String {
        val mac = Mac.getInstance(algorithm)
        mac.init(SecretKeySpec(secret.toByteArray(), algorithm))
        return java.util.Base64.getEncoder().encodeToString(mac.doFinal(data.toByteArray()))
    }

    /**
     * Constant-time string comparison to mitigate timing attacks.
     */
    private fun secureCompare(a: String, b: String): Boolean {
        if (a.length != b.length) return false
        var result = 0
        for (i in a.indices) {
            result = result or (a[i].code xor b[i].code)
        }
        return result == 0
    }

    /**
     * Extension function to convert a byte array to a lowercase hex string.
     */
    private fun ByteArray.toHexString(): String =
        joinToString("") { "%02x".format(it) }
}
