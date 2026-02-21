package io.botbat.camel.config

import io.smallrye.config.ConfigMapping
import io.smallrye.config.WithDefault
import java.util.Optional

@ConfigMapping(prefix = "botbat.redis")
interface RedisConfig {

    /** Redis server hostname */
    @WithDefault("localhost")
    fun host(): String

    /** Redis server port */
    @WithDefault("6379")
    fun port(): Int

    /** Redis password (empty means no auth) */
    fun password(): Optional<String>

    /** Redis database index */
    @WithDefault("0")
    fun database(): Int

    /** Whether to use SSL/TLS for the Redis connection */
    @WithDefault("false")
    fun ssl(): Boolean
}
