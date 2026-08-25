package io.botbat.camel.config

import io.smallrye.config.ConfigMapping
import io.smallrye.config.WithDefault
import java.util.Optional

@ConfigMapping(prefix = "botbat.unomi")
interface UnomiConfig {

    /** Base URL for the Unomi REST API (e.g. http://localhost:8181/cxs/) */
    fun baseUrl(): String

    /** Unomi basic-auth username */
    fun username(): String

    /** Unomi basic-auth password */
    fun password(): String

    /** HTTP connect timeout in milliseconds */
    @WithDefault("5000")
    fun connectTimeoutMs(): Int

    /** HTTP read timeout in milliseconds */
    @WithDefault("10000")
    fun readTimeoutMs(): Int
}
