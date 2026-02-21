package io.botbat.camel.routes

import io.botbat.camel.model.workflow.IntegrationRequest
import io.botbat.camel.model.workflow.IntegrationResponse
import io.botbat.camel.model.workflow.ResponseMetadata
import io.botbat.camel.model.workflow.ResponseStatus
import io.botbat.camel.model.workflow.ErrorInfo
import io.botbat.camel.services.UnomiClientService
import com.fasterxml.jackson.databind.ObjectMapper
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import org.apache.camel.Exchange
import org.apache.camel.LoggingLevel
import org.apache.camel.builder.RouteBuilder
import java.time.Instant

/**
 * Routes for bidirectional data synchronization between the internal data store
 * and external CRM / analytics systems.
 *
 * Supports the following actions:
 *   - `sync-contacts-to-crm`  — export contacts from PostgreSQL to an external CRM webhook
 *   - `sync-contacts-from-crm` — import contacts from an external CRM API into PostgreSQL
 *   - `sync-events-export`     — export events from Unomi to an external analytics endpoint
 *
 * A RabbitMQ consumer on the `Camel-data-sync` queue feeds into the same
 * processing pipeline for asynchronous sync operations.
 */
@ApplicationScoped
class DataSyncRoute : RouteBuilder() {

    @Inject
    lateinit var unomiClientService: UnomiClientService

    @Inject
    lateinit var objectMapper: ObjectMapper

    override fun configure() {

        // -----------------------------------------------------------------
        // Main entry point (synchronous via direct)
        // -----------------------------------------------------------------
        from("direct:data-sync")
            .routeId("data-sync")
            .log(LoggingLevel.DEBUG, "Data sync requested: requestId=\${header.CamelRequestId}")
            .process { exchange ->
                val request = exchange.getIn().getBody(IntegrationRequest::class.java)
                exchange.getIn().setHeader("CamelRequestId", request.requestId)
                exchange.getIn().setHeader("CamelIntegrationName", request.integrationName)
                exchange.getIn().setHeader("CamelOrganizationId", request.organizationId)
                exchange.getIn().setHeader("CamelSyncAction", request.action)
                exchange.setProperty("OriginalRequest", request)
            }
            .choice()
                .`when`(header("CamelSyncAction").isEqualTo("sync-contacts-to-crm"))
                    .to("direct:sync-contacts-export")
                .`when`(header("CamelSyncAction").isEqualTo("sync-contacts-from-crm"))
                    .to("direct:sync-contacts-import")
                .`when`(header("CamelSyncAction").isEqualTo("sync-events-export"))
                    .to("direct:sync-events-export")
                .otherwise()
                    .log(LoggingLevel.WARN, "Unknown data-sync action: \${header.CamelSyncAction}")
                    .process { exchange ->
                        val requestId = exchange.getIn().getHeader("CamelRequestId", "", String::class.java)
                        exchange.getIn().body = IntegrationResponse(
                            requestId = requestId,
                            integrationName = "data-sync",
                            status = ResponseStatus.FAILURE,
                            error = ErrorInfo(
                                code = "UNKNOWN_ACTION",
                                message = "Unsupported data-sync action: ${exchange.getIn().getHeader("CamelSyncAction")}",
                                retryable = false
                            )
                        )
                    }
            .end()

        // -----------------------------------------------------------------
        // RabbitMQ consumer — feeds into the same pipeline
        // -----------------------------------------------------------------
        from("rabbitmq:Camel-data-sync?queue=Camel-data-sync&autoDelete=false&durable=true")
            .routeId("data-sync-rabbitmq")
            .log(LoggingLevel.DEBUG, "Received data-sync message from RabbitMQ")
            .unmarshal().json(IntegrationRequest::class.java)
            .to("direct:data-sync")

        // -----------------------------------------------------------------
        // Export contacts from PostgreSQL to external CRM
        // -----------------------------------------------------------------
        from("direct:sync-contacts-export")
            .routeId("sync-contacts-export")
            .log(LoggingLevel.INFO, "Starting contacts export to CRM for orgId=\${header.CamelOrganizationId}")
            .process { exchange ->
                val request = exchange.getProperty("OriginalRequest", IntegrationRequest::class.java)
                val orgId = request.organizationId

                // Set query parameter for SQL component
                exchange.getIn().setHeader("orgId", orgId)
            }
            .to("sql:SELECT * FROM contacts WHERE organization_id = :#orgId?dataSource=#default")
            .process { exchange ->
                val request = exchange.getProperty("OriginalRequest", IntegrationRequest::class.java)
                val payload = request.payload

                @Suppress("UNCHECKED_CAST")
                val contacts = exchange.getIn().body as? List<Map<String, Any?>> ?: emptyList()

                log.info("Fetched {} contacts for export, orgId={}", contacts.size, request.organizationId)

                // Transform contacts to CRM format
                val crmContacts = contacts.map { contact ->
                    mapOf(
                        "externalId" to contact["id"],
                        "email" to contact["email"],
                        "firstName" to contact["first_name"],
                        "lastName" to contact["last_name"],
                        "phone" to contact["phone"],
                        "organizationId" to contact["organization_id"],
                        "attributes" to contact["attributes"],
                        "syncedAt" to Instant.now().toString()
                    )
                }

                val crmPayload = mapOf(
                    "source" to "botbat",
                    "organizationId" to request.organizationId,
                    "contacts" to crmContacts,
                    "totalCount" to crmContacts.size
                )

                exchange.getIn().body = objectMapper.writeValueAsString(crmPayload)

                // Resolve the CRM webhook URL from the original request payload
                val webhookUrl = payload["crmWebhookUrl"] as? String
                    ?: payload["webhookUrl"] as? String
                    ?: throw IllegalArgumentException("Missing crmWebhookUrl in data-sync payload")
                exchange.getIn().setHeader(Exchange.HTTP_URI, webhookUrl)
                exchange.getIn().setHeader(Exchange.HTTP_METHOD, "POST")
                exchange.getIn().setHeader("Content-Type", "application/json")
            }
            .toD("\${header.${Exchange.HTTP_URI}}?bridgeEndpoint=true")
            .process { exchange ->
                val responseCode = exchange.getIn().getHeader(Exchange.HTTP_RESPONSE_CODE, Int::class.java) ?: 0
                val requestId = exchange.getIn().getHeader("CamelRequestId", "", String::class.java)

                val success = responseCode in 200..299

                exchange.getIn().body = IntegrationResponse(
                    requestId = requestId,
                    integrationName = "data-sync",
                    status = if (success) ResponseStatus.SUCCESS else ResponseStatus.FAILURE,
                    result = mapOf(
                        "action" to "sync-contacts-to-crm",
                        "httpResponseCode" to responseCode,
                        "syncedAt" to Instant.now().toString()
                    ),
                    error = if (!success) ErrorInfo(
                        code = "CRM_EXPORT_FAILED",
                        message = "CRM webhook returned HTTP $responseCode",
                        retryable = responseCode >= 500
                    ) else null,
                    metadata = ResponseMetadata(timestamp = Instant.now().toString())
                )
            }

        // -----------------------------------------------------------------
        // Import contacts from external CRM API into PostgreSQL
        // -----------------------------------------------------------------
        from("direct:sync-contacts-import")
            .routeId("sync-contacts-import")
            .log(LoggingLevel.INFO, "Starting contacts import from CRM for orgId=\${header.CamelOrganizationId}")
            .process { exchange ->
                val request = exchange.getProperty("OriginalRequest", IntegrationRequest::class.java)
                val payload = request.payload

                val crmApiUrl = payload["crmApiUrl"] as? String
                    ?: payload["apiUrl"] as? String
                    ?: throw IllegalArgumentException("Missing crmApiUrl in data-sync payload")

                exchange.getIn().setHeader(Exchange.HTTP_URI, crmApiUrl)
                exchange.getIn().setHeader(Exchange.HTTP_METHOD, "GET")
                exchange.getIn().setHeader("Content-Type", "application/json")

                // Forward any auth headers provided in the payload
                val authHeader = payload["authorizationHeader"] as? String
                if (!authHeader.isNullOrBlank()) {
                    exchange.getIn().setHeader("Authorization", authHeader)
                }
            }
            .toD("\${header.${Exchange.HTTP_URI}}?bridgeEndpoint=true")
            .process { exchange ->
                val request = exchange.getProperty("OriginalRequest", IntegrationRequest::class.java)
                val responseBody = exchange.getIn().getBody(String::class.java) ?: "[]"

                @Suppress("UNCHECKED_CAST")
                val crmContacts: List<Map<String, Any?>> = try {
                    val parsed = objectMapper.readValue(responseBody, Map::class.java)
                    (parsed["contacts"] ?: parsed["data"] ?: parsed["results"]) as? List<Map<String, Any?>>
                        ?: objectMapper.readValue(responseBody, List::class.java) as List<Map<String, Any?>>
                } catch (e: Exception) {
                    objectMapper.readValue(responseBody, List::class.java) as List<Map<String, Any?>>
                }

                log.info("Fetched {} contacts from CRM for import, orgId={}", crmContacts.size, request.organizationId)

                // Transform CRM contacts to internal format for upsert
                val internalContacts = crmContacts.map { contact ->
                    mapOf(
                        "email" to (contact["email"] ?: contact["emailAddress"]),
                        "first_name" to (contact["firstName"] ?: contact["first_name"]),
                        "last_name" to (contact["lastName"] ?: contact["last_name"]),
                        "phone" to (contact["phone"] ?: contact["phoneNumber"]),
                        "organization_id" to request.organizationId,
                        "source" to "crm_import",
                        "synced_at" to Instant.now().toString()
                    )
                }

                exchange.setProperty("ImportContacts", internalContacts)
                exchange.setProperty("ImportCount", internalContacts.size)
            }
            .split(exchangeProperty("ImportContacts"))
                .process { exchange ->
                    @Suppress("UNCHECKED_CAST")
                    val contact = exchange.getIn().body as Map<String, Any?>
                    exchange.getIn().setHeader("contactEmail", contact["email"])
                    exchange.getIn().setHeader("contactFirstName", contact["first_name"])
                    exchange.getIn().setHeader("contactLastName", contact["last_name"])
                    exchange.getIn().setHeader("contactPhone", contact["phone"])
                    exchange.getIn().setHeader("contactOrgId", contact["organization_id"])
                    exchange.getIn().setHeader("contactSource", contact["source"])
                }
                .to("sql:INSERT INTO contacts (email, first_name, last_name, phone, organization_id, source, updated_at) " +
                    "VALUES (:#contactEmail, :#contactFirstName, :#contactLastName, :#contactPhone, " +
                    ":#contactOrgId, :#contactSource, now()) " +
                    "ON CONFLICT (email, organization_id) DO UPDATE SET " +
                    "first_name = EXCLUDED.first_name, last_name = EXCLUDED.last_name, " +
                    "phone = EXCLUDED.phone, source = EXCLUDED.source, updated_at = now()" +
                    "?dataSource=#default")
            .end()
            .process { exchange ->
                val requestId = exchange.getIn().getHeader("CamelRequestId", "", String::class.java)
                val importCount = exchange.getProperty("ImportCount", 0, Int::class.java)

                exchange.getIn().body = IntegrationResponse(
                    requestId = requestId,
                    integrationName = "data-sync",
                    status = ResponseStatus.SUCCESS,
                    result = mapOf(
                        "action" to "sync-contacts-from-crm",
                        "importedCount" to importCount,
                        "syncedAt" to Instant.now().toString()
                    ),
                    metadata = ResponseMetadata(timestamp = Instant.now().toString())
                )
            }

        // -----------------------------------------------------------------
        // Export events from Unomi to external analytics endpoint
        // -----------------------------------------------------------------
        from("direct:sync-events-export")
            .routeId("sync-events-export")
            .log(LoggingLevel.INFO, "Starting events export from Unomi for orgId=\${header.CamelOrganizationId}")
            .process { exchange ->
                val request = exchange.getProperty("OriginalRequest", IntegrationRequest::class.java)
                val payload = request.payload

                // Build the Unomi search condition from the request payload
                @Suppress("UNCHECKED_CAST")
                val condition = payload["eventCondition"] as? Map<String, Any?> ?: mapOf(
                    "type" to "booleanCondition",
                    "parameterValues" to mapOf(
                        "operator" to "and",
                        "subConditions" to listOf(
                            mapOf(
                                "type" to "sessionPropertyCondition",
                                "parameterValues" to mapOf(
                                    "propertyName" to "scope",
                                    "comparisonOperator" to "equals",
                                    "propertyValue" to request.organizationId
                                )
                            )
                        )
                    )
                )

                val offset = (payload["offset"] as? Number)?.toInt() ?: 0
                val limit = (payload["limit"] as? Number)?.toInt() ?: 100

                log.debug("Querying Unomi events: offset={}, limit={}, orgId={}", offset, limit, request.organizationId)

                val eventsResponse = unomiClientService.searchEvents(condition, offset, limit)

                @Suppress("UNCHECKED_CAST")
                val events = eventsResponse["list"] as? List<Map<String, Any?>> ?: emptyList()

                log.info("Fetched {} events from Unomi for export, orgId={}", events.size, request.organizationId)

                // Transform Unomi events to external analytics format
                val analyticsEvents = events.map { event ->
                    mapOf(
                        "eventId" to event["itemId"],
                        "eventType" to event["eventType"],
                        "scope" to event["scope"],
                        "profileId" to event["profileId"],
                        "sessionId" to event["sessionId"],
                        "timestamp" to event["timeStamp"],
                        "properties" to event["properties"],
                        "source" to event["source"],
                        "target" to event["target"],
                        "organizationId" to request.organizationId,
                        "exportedAt" to Instant.now().toString()
                    )
                }

                val analyticsPayload = mapOf(
                    "source" to "botbat-unomi",
                    "organizationId" to request.organizationId,
                    "events" to analyticsEvents,
                    "totalCount" to analyticsEvents.size,
                    "offset" to offset,
                    "limit" to limit
                )

                exchange.getIn().body = objectMapper.writeValueAsString(analyticsPayload)

                // Resolve the external analytics endpoint from the request payload
                val analyticsUrl = payload["analyticsEndpointUrl"] as? String
                    ?: payload["webhookUrl"] as? String
                    ?: throw IllegalArgumentException("Missing analyticsEndpointUrl in data-sync payload")
                exchange.getIn().setHeader(Exchange.HTTP_URI, analyticsUrl)
                exchange.getIn().setHeader(Exchange.HTTP_METHOD, "POST")
                exchange.getIn().setHeader("Content-Type", "application/json")

                // Forward any auth headers provided in the payload
                val authHeader = payload["authorizationHeader"] as? String
                if (!authHeader.isNullOrBlank()) {
                    exchange.getIn().setHeader("Authorization", authHeader)
                }
            }
            .toD("\${header.${Exchange.HTTP_URI}}?bridgeEndpoint=true")
            .process { exchange ->
                val responseCode = exchange.getIn().getHeader(Exchange.HTTP_RESPONSE_CODE, Int::class.java) ?: 0
                val requestId = exchange.getIn().getHeader("CamelRequestId", "", String::class.java)

                val success = responseCode in 200..299

                exchange.getIn().body = IntegrationResponse(
                    requestId = requestId,
                    integrationName = "data-sync",
                    status = if (success) ResponseStatus.SUCCESS else ResponseStatus.FAILURE,
                    result = mapOf(
                        "action" to "sync-events-export",
                        "httpResponseCode" to responseCode,
                        "syncedAt" to Instant.now().toString()
                    ),
                    error = if (!success) ErrorInfo(
                        code = "ANALYTICS_EXPORT_FAILED",
                        message = "Analytics endpoint returned HTTP $responseCode",
                        retryable = responseCode >= 500
                    ) else null,
                    metadata = ResponseMetadata(timestamp = Instant.now().toString())
                )
            }
    }
}
