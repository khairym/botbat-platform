package io.botbat.camel.config

import io.smallrye.config.ConfigMapping
import io.smallrye.config.WithDefault
import java.util.Optional

/**
 * Aggregated configuration for all channel providers.
 * Each nested interface maps to a provider-specific prefix.
 */
@ConfigMapping(prefix = "botbat")
interface ChannelProviderConfig {

    /** WhatsApp Cloud API configuration */
    fun whatsapp(): WhatsAppConfig

    /** Twilio SMS/Voice configuration */
    fun twilio(): TwilioConfig

    /** SMTP email configuration */
    fun smtp(): SmtpConfig

    /** AWS SES email configuration */
    fun ses(): SesConfig

    /** AWS S3 storage configuration */
    fun s3(): S3Config

    // -------------------------------------------------------------------------
    // WhatsApp
    // -------------------------------------------------------------------------
    interface WhatsAppConfig {

        @WithDefault("https://graph.facebook.com/v18.0")
        fun apiUrl(): String

        fun accessToken(): Optional<String>

        fun phoneNumberId(): Optional<String>

        fun webhookVerifyToken(): Optional<String>
    }

    // -------------------------------------------------------------------------
    // Twilio
    // -------------------------------------------------------------------------
    interface TwilioConfig {

        fun accountSid(): Optional<String>

        fun authToken(): Optional<String>

        fun fromNumber(): Optional<String>

        @WithDefault("https://api.twilio.com/2010-04-01")
        fun apiUrl(): String
    }

    // -------------------------------------------------------------------------
    // SMTP
    // -------------------------------------------------------------------------
    interface SmtpConfig {

        @WithDefault("localhost")
        fun host(): String

        @WithDefault("587")
        fun port(): Int

        fun username(): Optional<String>

        fun password(): Optional<String>

        @WithDefault("noreply@botbat.io")
        fun fromAddress(): String

        @WithDefault("true")
        fun starttls(): Boolean
    }

    // -------------------------------------------------------------------------
    // AWS SES
    // -------------------------------------------------------------------------
    interface SesConfig {

        @WithDefault("us-east-1")
        fun region(): String

        fun accessKey(): Optional<String>

        fun secretKey(): Optional<String>

        @WithDefault("noreply@botbat.io")
        fun fromAddress(): String
    }

    // -------------------------------------------------------------------------
    // AWS S3
    // -------------------------------------------------------------------------
    interface S3Config {

        @WithDefault("us-east-1")
        fun region(): String

        fun accessKey(): Optional<String>

        fun secretKey(): Optional<String>

        @WithDefault("botbat-assets")
        fun bucket(): String
    }
}
