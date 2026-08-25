package io.botbat.camel

import io.quarkus.runtime.Quarkus
import io.quarkus.runtime.annotations.QuarkusMain

@QuarkusMain
class BotbatCamelApplication

fun main(args: Array<String>) {
    Quarkus.run(*args)
}
