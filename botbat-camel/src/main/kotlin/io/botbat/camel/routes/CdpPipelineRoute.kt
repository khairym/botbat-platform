package io.botbat.camel.routes

import io.botbat.camel.model.cdp.CdpProfile
import io.botbat.camel.model.workflow.ErrorInfo
import io.botbat.camel.model.workflow.IntegrationRequest
import io.botbat.camel.model.workflow.IntegrationResponse
import io.botbat.camel.model.workflow.ResponseMetadata
import io.botbat.camel.model.workflow.ResponseStatus
import io.botbat.camel.processors.ProfileEnrichmentProcessor
import io.botbat.camel.services.UnomiClientService
import io.botbat.camel.transformers.UnomiEventTransformer
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import org.apache.camel.Exchange
import org.apache.camel.LoggingLevel
import org.apache.camel.builder.RouteBuilder
import org.apache.camel.model.dataformat.JsonLibrary
import org.apache.camel.processor.aggregate.GroupedBodyAggregationStrategy
import org.slf4j.LoggerFactory
import java.time.Instant

@ApplicationScoped
class CdpPipelineRoute : RouteBuilder() {

    private val log = LoggerFactory.getLogger(CdpPipelineRoute::class.java)

    @Inject
    lateinit var unomiClientService: UnomiClientService

    @Inject
    lateinit var profileEnrichmentProcessor: ProfileEnrichmentProcessor

    @Inject
    lateinit var unomiEventTransformer: UnomiEventTransformer

    override fun configure() {

        // ── CDP-specific error handling ─────────────────────────────────
        onException(Exception::class.java)
            .routeId("cdp-pipeline-error-handler")
            .maximumRedeliveries(3)
            .redeliveryDelay(1000)
            .backOffMultiplier(2.0)
            .useExponentialBackOff()
            .retryAttemptedLogLevel(LoggingLevel.WARN)
            .retriesExhaustedLogLevel(LoggingLevel.ERROR)
            .logRetryAttempted(true)
            .logExhausted(true)
            .handled(true)
            .process { exchange ->
                val cause = exchange.getProperty(Exchange.EXCEPTION_CAUGHT, Exception::class.java)
                log.error(
                    "CDP Pipeline error after retries exhausted [{}]: {}",
                    exchange.exchangeId, cause?.message
                )
                val response = IntegrationResponse(
                    requestId = exchange.exchangeId,
                    integrationName = "cdp-pipeline",
                    status = ResponseStatus.FAILURE,
                    error = ErrorInfo(
                        code = "CDP_PROCESSING_ERROR",
                        message = cause?.message ?: "Unknown CDP pipeline error",
                        retryable = false
                    ),
                    metadata = ResponseMetadata(timestamp = Instant.now().toString())
                )
                exchange.getIn().body = response
            }
            .to("rabbitmq:cdp-pipeline.dlq?exchangeType=direct&autoDelete=false&durable=true")
        .end()

        // ── RabbitMQ consumer ───────────────────────────────────────────
        // Accepts CdpPipelineMessage (from botbat-apis) as a raw Map since
        // the message shape differs from IntegrationRequest.
        from("rabbitmq:Camel-cdp-pipeline?queue=Camel-cdp-pipeline&autoDelete=false&durable=true")
            .routeId("cdp-pipeline-rabbitmq-consumer")
            .log(LoggingLevel.DEBUG, "CDP Pipeline received message from RabbitMQ")
            .unmarshal().json(JsonLibrary.Jackson, Map::class.java)
            .to("direct:cdp-pipeline")

        // ── Main entry point ────────────────────────────────────────────
        from("direct:cdp-pipeline")
            .routeId("cdp-pipeline-main")
            .log(LoggingLevel.DEBUG, "CDP Pipeline routing action: \${body[action]}")
            .process { exchange ->
                @Suppress("UNCHECKED_CAST")
                val body = exchange.getIn().body as Map<String, Any?>
                val action = body["action"] as? String
                exchange.setProperty("cdpAction", action)
                exchange.setProperty("cdpMessage", body)
            }
            .choice()
                .`when`(exchangeProperty("cdpAction").isEqualTo("profile-enrich"))
                    .to("direct:cdp-profile-enrich-v2")
                .`when`(exchangeProperty("cdpAction").isEqualTo("event-track"))
                    .to("direct:cdp-event-track-aggregate")
                .`when`(exchangeProperty("cdpAction").isEqualTo("segment-evaluate"))
                    .to("direct:cdp-segment-evaluate")
                .otherwise()
                    .log(LoggingLevel.WARN, "Unknown CDP action: \${exchangeProperty.cdpAction}")
            .end()

        // ── Legacy entry point (IntegrationRequest) ─────────────────────
        from("direct:cdp-pipeline-legacy")
            .routeId("cdp-pipeline-legacy")
            .log(LoggingLevel.INFO, "CDP Pipeline (legacy IntegrationRequest): \${body}")
            .choice()
                .`when`(simple("\${body.action} == 'profile-enrich'"))
                    .to("direct:cdp-profile-enrich")
                .`when`(simple("\${body.action} == 'event-track'"))
                    .to("direct:cdp-event-track")
                .`when`(simple("\${body.action} == 'segment-evaluate'"))
                    .to("direct:cdp-segment-evaluate")
                .otherwise()
                    .log(LoggingLevel.WARN, "Unknown CDP action: \${body.action}")
            .end()

        // ── Batch aggregation for event-track ───────────────────────────
        // Collects events within a 1-second window (max 50) before sending
        // a single /eventcollector call for throughput optimization (SC-005).
        from("direct:cdp-event-track-aggregate")
            .routeId("cdp-event-track-aggregate")
            .aggregate(constant(true), GroupedBodyAggregationStrategy())
                .completionTimeout(1000L)
                .completionSize(50)
                .to("direct:cdp-event-track-batch")

        // ── Batch event tracking ────────────────────────────────────────
        from("direct:cdp-event-track-batch")
            .routeId("cdp-event-track-batch")
            .log(LoggingLevel.INFO, "CDP Event Track batch: processing \${body.size()} message(s)")
            .process(unomiEventTransformer)
            .process { exchange ->
                @Suppress("UNCHECKED_CAST")
                val eventPayload = exchange.getIn().body as Map<String, Any?>
                val success = unomiClientService.trackEvent(eventPayload)

                @Suppress("UNCHECKED_CAST")
                val events = eventPayload["events"] as? List<*> ?: emptyList<Any>()

                if (!success) {
                    log.error("Unomi trackEvent failed for batch of {} events", events.size)
                    throw RuntimeException("Unomi /eventcollector returned non-2xx for batch of ${events.size} events")
                }

                log.info("Successfully tracked batch of {} events to Unomi", events.size)

                val response = IntegrationResponse(
                    requestId = exchange.exchangeId,
                    integrationName = "cdp-pipeline",
                    status = ResponseStatus.SUCCESS,
                    result = mapOf("tracked" to true, "eventCount" to events.size),
                    metadata = ResponseMetadata(timestamp = Instant.now().toString())
                )
                exchange.getIn().body = response
            }

        // ── Single event tracking (legacy/direct) ───────────────────────
        from("direct:cdp-event-track")
            .routeId("cdp-event-track")
            .log(LoggingLevel.INFO, "CDP Event Track: processing single request")
            .process(unomiEventTransformer)
            .process { exchange ->
                @Suppress("UNCHECKED_CAST")
                val eventPayload = exchange.getIn().body as Map<String, Any?>
                val success = unomiClientService.trackEvent(eventPayload)

                if (!success) {
                    log.error("Unomi trackEvent failed for single event")
                    throw RuntimeException("Unomi /eventcollector returned non-2xx for single event")
                }

                val request = exchange.getProperty("CamelOriginalRequest", IntegrationRequest::class.java)
                    ?: IntegrationRequest(
                        requestId = exchange.exchangeId,
                        integrationName = "cdp-pipeline",
                        action = "event-track",
                        organizationId = ""
                    )

                val response = IntegrationResponse(
                    requestId = request.requestId,
                    integrationName = request.integrationName,
                    status = ResponseStatus.SUCCESS,
                    result = mapOf("tracked" to true),
                    metadata = ResponseMetadata(timestamp = Instant.now().toString())
                )
                exchange.getIn().body = response
            }

        // ── Profile enrichment from CdpPipelineMessage ──────────────────
        from("direct:cdp-profile-enrich-v2")
            .routeId("cdp-profile-enrich-v2")
            .log(LoggingLevel.INFO, "CDP Profile Enrich (v2): processing CdpPipelineMessage")
            .process { exchange ->
                @Suppress("UNCHECKED_CAST")
                val message = exchange.getProperty("cdpMessage") as Map<String, Any?>
                @Suppress("UNCHECKED_CAST")
                val payload = message["payload"] as? Map<String, Any?> ?: emptyMap()
                @Suppress("UNCHECKED_CAST")
                val profileUpdate = payload["profileUpdate"] as? Map<String, Any?> ?: emptyMap()
                @Suppress("UNCHECKED_CAST")
                val metadata = message["metadata"] as? Map<String, Any?> ?: emptyMap()

                val profileId = profileUpdate["profileId"] as? String
                    ?: throw IllegalArgumentException("profileId is required for profile-enrich action")
                @Suppress("UNCHECKED_CAST")
                val properties = profileUpdate["properties"] as? Map<String, Any?> ?: emptyMap()
                val scope = profileUpdate["scope"] as? String
                    ?: metadata["organizationId"] as? String ?: "botbat"

                // Convert to IntegrationRequest for the existing processor
                val request = IntegrationRequest(
                    requestId = metadata["correlationId"] as? String ?: exchange.exchangeId,
                    integrationName = "cdp-pipeline",
                    action = "profile-enrich",
                    organizationId = metadata["organizationId"] as? String ?: "",
                    payload = mapOf(
                        "profileId" to profileId,
                        "properties" to properties,
                        "scope" to scope
                    )
                )
                exchange.getIn().body = request
            }
            .to("direct:cdp-profile-enrich")

        // ── Profile enrichment sub-route (IntegrationRequest) ───────────
        from("direct:cdp-profile-enrich")
            .routeId("cdp-profile-enrich")
            .log(LoggingLevel.INFO, "CDP Profile Enrich: processing request")
            .process(profileEnrichmentProcessor)
            .process { exchange ->
                val enrichedProfile = exchange.getIn().body as CdpProfile
                val request = exchange.getProperty("CamelOriginalRequest", IntegrationRequest::class.java)
                    ?: IntegrationRequest(
                        requestId = exchange.exchangeId,
                        integrationName = "cdp-pipeline",
                        action = "profile-enrich",
                        organizationId = ""
                    )

                val response = IntegrationResponse(
                    requestId = request.requestId,
                    integrationName = request.integrationName,
                    status = ResponseStatus.SUCCESS,
                    result = mapOf(
                        "profileId" to enrichedProfile.itemId,
                        "properties" to enrichedProfile.properties,
                        "segments" to enrichedProfile.segments
                    ),
                    metadata = ResponseMetadata(
                        timestamp = Instant.now().toString()
                    )
                )
                exchange.getIn().body = response
            }

        // ── Segment evaluation sub-route ────────────────────────────────
        from("direct:cdp-segment-evaluate")
            .routeId("cdp-segment-evaluate")
            .log(LoggingLevel.INFO, "CDP Segment Evaluate: processing request")
            .process { exchange ->
                @Suppress("UNCHECKED_CAST")
                val body = exchange.getIn().body

                val segmentId: String
                val profileId: String
                var requestId = exchange.exchangeId

                when (body) {
                    is IntegrationRequest -> {
                        exchange.setProperty("CamelOriginalRequest", body)
                        requestId = body.requestId
                        segmentId = body.payload["segmentId"] as? String
                            ?: throw IllegalArgumentException("segmentId is required for segment-evaluate action")
                        profileId = body.payload["profileId"] as? String
                            ?: throw IllegalArgumentException("profileId is required for segment-evaluate action")
                    }
                    is Map<*, *> -> {
                        @Suppress("UNCHECKED_CAST")
                        val map = body as Map<String, Any?>
                        @Suppress("UNCHECKED_CAST")
                        val payload = map["payload"] as? Map<String, Any?> ?: map
                        @Suppress("UNCHECKED_CAST")
                        val metadata = map["metadata"] as? Map<String, Any?> ?: emptyMap()
                        requestId = metadata["correlationId"] as? String ?: exchange.exchangeId
                        segmentId = payload["segmentId"] as? String
                            ?: throw IllegalArgumentException("segmentId is required for segment-evaluate action")
                        profileId = payload["profileId"] as? String
                            ?: throw IllegalArgumentException("profileId is required for segment-evaluate action")
                    }
                    else -> throw IllegalArgumentException("Unexpected body type: ${body?.javaClass?.name}")
                }

                // Query the profile from Unomi to check segment membership
                val profile = unomiClientService.getProfile(profileId)
                val isMatch = profile?.segments?.contains(segmentId) ?: false

                val response = IntegrationResponse(
                    requestId = requestId,
                    integrationName = "cdp-pipeline",
                    status = ResponseStatus.SUCCESS,
                    result = mapOf(
                        "segmentId" to segmentId,
                        "profileId" to profileId,
                        "match" to isMatch
                    ),
                    metadata = ResponseMetadata(
                        timestamp = Instant.now().toString()
                    )
                )
                exchange.getIn().body = response
            }
    }
}
