package io.botbat.camel.routes

import io.botbat.camel.model.workflow.ErrorInfo
import io.botbat.camel.model.workflow.IntegrationResponse
import io.botbat.camel.model.workflow.ResponseStatus
import jakarta.enterprise.context.ApplicationScoped
import org.apache.camel.Exchange
import org.apache.camel.LoggingLevel
import org.apache.camel.builder.RouteConfigurationBuilder
import org.eclipse.microprofile.config.inject.ConfigProperty

@ApplicationScoped
class ErrorHandlingRoute : RouteConfigurationBuilder() {

    @ConfigProperty(name = "botbat.error-handling.max-retries", defaultValue = "3")
    lateinit var maxRetries: String

    @ConfigProperty(name = "botbat.error-handling.retry-delay-ms", defaultValue = "1000")
    lateinit var retryDelayMs: String

    @ConfigProperty(name = "botbat.error-handling.backoff-multiplier", defaultValue = "2.0")
    lateinit var backoffMultiplier: String

    @ConfigProperty(name = "botbat.error-handling.dead-letter-queue", defaultValue = "botbat.dlq")
    lateinit var deadLetterQueue: String

    override fun configuration() {
        routeConfiguration()
            .onException(Exception::class.java)
                .maximumRedeliveries(maxRetries.toInt())
                .redeliveryDelay(retryDelayMs.toLong())
                .backOffMultiplier(backoffMultiplier.toDouble())
                .useExponentialBackOff()
                .retryAttemptedLogLevel(LoggingLevel.WARN)
                .retriesExhaustedLogLevel(LoggingLevel.ERROR)
                .logRetryAttempted(true)
                .logExhausted(true)
                .logStackTrace(true)
                .onRedelivery { exchange ->
                    val attempt = exchange.getIn().getHeader(Exchange.REDELIVERY_COUNTER, Int::class.java) ?: 0
                    val exceptionMessage = exchange.getProperty(Exchange.EXCEPTION_CAUGHT, Exception::class.java)?.message
                    log.warn(
                        "Retry attempt {} for exchange [{}]: {}",
                        attempt,
                        exchange.exchangeId,
                        exceptionMessage
                    )
                }
                .handled(true)
                .process { exchange ->
                    val cause = exchange.getProperty(Exchange.EXCEPTION_CAUGHT, Exception::class.java)
                    val requestId = exchange.getIn().getHeader("CamelRequestId", "") as String
                    val integrationName = exchange.getIn().getHeader("CamelIntegrationName", "unknown") as String

                    log.error(
                        "All retries exhausted for exchange [{}], requestId=[{}]: {}",
                        exchange.exchangeId,
                        requestId,
                        cause?.message
                    )

                    val errorResponse = IntegrationResponse(
                        requestId = requestId,
                        integrationName = integrationName,
                        status = ResponseStatus.FAILURE,
                        error = ErrorInfo(
                            code = "PROCESSING_ERROR",
                            message = cause?.message ?: "Unknown error occurred",
                            retryable = false
                        )
                    )

                    exchange.getIn().body = errorResponse
                }
                .to("rabbitmq:$deadLetterQueue?exchangeType=direct&autoDelete=false&durable=true")
            .end()

        routeConfiguration("circuit-breaker-config")
            .intercept()
                .circuitBreaker()
                    .resilience4jConfiguration()
                        .minimumNumberOfCalls(5)
                        .slidingWindowSize(10)
                        .failureRateThreshold(50.0f)
                        .waitDurationInOpenState(30)
                        .permittedNumberOfCallsInHalfOpenState(3)
                    .end()
                    .process { exchange ->
                        // passthrough — circuit breaker wraps downstream processing
                    }
                .onFallback()
                    .process { exchange ->
                        val requestId = exchange.getIn().getHeader("CamelRequestId", "") as String
                        val integrationName = exchange.getIn().getHeader("CamelIntegrationName", "unknown") as String

                        log.warn("Circuit breaker open for exchange [{}], requestId=[{}]", exchange.exchangeId, requestId)

                        val fallbackResponse = IntegrationResponse(
                            requestId = requestId,
                            integrationName = integrationName,
                            status = ResponseStatus.FAILURE,
                            error = ErrorInfo(
                                code = "CIRCUIT_BREAKER_OPEN",
                                message = "Service temporarily unavailable due to circuit breaker",
                                retryable = true
                            )
                        )

                        exchange.getIn().body = fallbackResponse
                    }
                .endCircuitBreaker()
    }
}
