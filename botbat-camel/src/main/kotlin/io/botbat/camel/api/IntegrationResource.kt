package io.botbat.camel.api

import io.botbat.camel.model.workflow.IntegrationRequest
import io.botbat.camel.model.workflow.IntegrationResponse
import io.botbat.camel.model.workflow.ResponseStatus
import io.botbat.camel.model.workflow.ResponseMetadata
import jakarta.inject.Inject
import jakarta.ws.rs.*
import jakarta.ws.rs.core.MediaType
import jakarta.ws.rs.core.Response
import org.apache.camel.ProducerTemplate
import java.time.Instant

@Path("/api/integrations")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
class IntegrationResource {

    @Inject
    lateinit var producerTemplate: ProducerTemplate

    @POST
    @Path("/channel-gateway/route")
    fun channelGateway(request: IntegrationRequest): Response {
        return executeRoute("direct:channel-gateway", request)
    }

    @POST
    @Path("/campaign/distribute")
    fun campaignDistribute(request: IntegrationRequest): Response {
        return executeRoute("direct:campaign-distributor", request)
    }

    @POST
    @Path("/cdp/profile/enrich")
    fun cdpProfileEnrich(request: IntegrationRequest): Response {
        return executeRoute("direct:cdp-pipeline", request.copy(action = "profile-enrich"))
    }

    @POST
    @Path("/cdp/event")
    fun cdpEventTrack(request: IntegrationRequest): Response {
        return executeRoute("direct:cdp-pipeline", request.copy(action = "event-track"))
    }

    @POST
    @Path("/cdp/segment/evaluate")
    fun cdpSegmentEvaluate(request: IntegrationRequest): Response {
        return executeRoute("direct:cdp-pipeline", request.copy(action = "segment-evaluate"))
    }

    @POST
    @Path("/webhook/{provider}")
    fun webhookProcess(@PathParam("provider") provider: String, request: IntegrationRequest): Response {
        val enriched = request.copy(
            payload = request.payload + ("provider" to provider)
        )
        return executeRoute("direct:webhook-processor", enriched)
    }

    @POST
    @Path("/file/import")
    fun fileImport(request: IntegrationRequest): Response {
        return executeRoute("direct:file-processor", request)
    }

    @POST
    @Path("/notification/send")
    fun notificationSend(request: IntegrationRequest): Response {
        return executeRoute("direct:notification-router", request)
    }

    @POST
    @Path("/data-sync/trigger")
    fun dataSync(request: IntegrationRequest): Response {
        return executeRoute("direct:data-sync", request)
    }

    private fun executeRoute(endpoint: String, request: IntegrationRequest): Response {
        val startTime = System.currentTimeMillis()
        return try {
            val result = producerTemplate.requestBody(endpoint, request)
            if (result is IntegrationResponse) {
                Response.ok(result).build()
            } else {
                Response.ok(
                    IntegrationResponse(
                        requestId = request.requestId,
                        integrationName = request.integrationName,
                        status = ResponseStatus.SUCCESS,
                        result = if (result is Map<*, *>) {
                            @Suppress("UNCHECKED_CAST")
                            result as Map<String, Any?>
                        } else {
                            mapOf("data" to result)
                        },
                        metadata = ResponseMetadata(
                            processingTimeMs = System.currentTimeMillis() - startTime,
                            timestamp = Instant.now().toString()
                        )
                    )
                ).build()
            }
        } catch (e: Exception) {
            Response.status(Response.Status.INTERNAL_SERVER_ERROR).entity(
                IntegrationResponse(
                    requestId = request.requestId,
                    integrationName = request.integrationName,
                    status = ResponseStatus.FAILURE,
                    error = io.botbat.camel.model.workflow.ErrorInfo(
                        code = "ROUTE_ERROR",
                        message = e.message ?: "Unknown error",
                        retryable = true
                    ),
                    metadata = ResponseMetadata(
                        processingTimeMs = System.currentTimeMillis() - startTime,
                        timestamp = Instant.now().toString()
                    )
                )
            ).build()
        }
    }
}
