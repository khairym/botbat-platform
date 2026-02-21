package io.botbat.camel.routes

import io.botbat.camel.model.file.ContactRecord
import io.botbat.camel.model.file.FileImportRequest
import io.botbat.camel.model.file.FileType
import io.botbat.camel.model.workflow.IntegrationRequest
import io.botbat.camel.model.workflow.IntegrationResponse
import io.botbat.camel.model.workflow.ResponseMetadata
import io.botbat.camel.model.workflow.ResponseStatus
import io.botbat.camel.processors.ContactValidatorProcessor
import io.botbat.camel.processors.CsvParserProcessor
import io.botbat.camel.processors.JsonParserProcessor
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import org.apache.camel.LoggingLevel
import org.apache.camel.builder.RouteBuilder
import org.apache.camel.model.dataformat.JsonLibrary
import com.fasterxml.jackson.databind.ObjectMapper
import com.fasterxml.jackson.module.kotlin.convertValue
import java.time.Instant

@ApplicationScoped
class FileProcessorRoute : RouteBuilder() {

    @Inject
    lateinit var csvParserProcessor: CsvParserProcessor

    @Inject
    lateinit var jsonParserProcessor: JsonParserProcessor

    @Inject
    lateinit var contactValidatorProcessor: ContactValidatorProcessor

    private val objectMapper = ObjectMapper().findAndRegisterModules()

    override fun configure() {

        // ── Main entry point ────────────────────────────────────────────
        from("direct:file-processor")
            .routeId("file-processor-main")
            .log(LoggingLevel.INFO, "File Processor received request: \${body}")
            .process { exchange ->
                val request = exchange.getIn().body as IntegrationRequest
                exchange.setProperty("CamelOriginalRequest", request)

                // Convert the payload map to a FileImportRequest
                val fileImportRequest: FileImportRequest = objectMapper.convertValue(request.payload)
                exchange.setProperty("CamelFileImportRequest", fileImportRequest)

                // Set headers for downstream processors
                exchange.getIn().setHeader("CamelFileMappings", fileImportRequest.mappings)
                exchange.getIn().setHeader("CamelFileSkipHeader", fileImportRequest.skipHeader)
                exchange.getIn().setHeader("CamelFileUrl", fileImportRequest.fileUrl)
                exchange.getIn().setHeader("CamelOrganizationId", request.organizationId)
            }
            .choice()
                .`when`(simple("\${exchangeProperty.CamelFileImportRequest.fileType} == '${FileType.CSV}'"))
                    .to("direct:file-parse-csv")
                .`when`(simple("\${exchangeProperty.CamelFileImportRequest.fileType} == '${FileType.JSON}'"))
                    .to("direct:file-parse-json")
                .otherwise()
                    .log(LoggingLevel.WARN, "Unsupported file type: \${exchangeProperty.CamelFileImportRequest.fileType}")
            .end()

        // ── RabbitMQ consumer ───────────────────────────────────────────
        from("rabbitmq:Camel-file-processor?queue=Camel-file-processor&autoDelete=false&durable=true")
            .routeId("file-processor-rabbitmq-consumer")
            .log(LoggingLevel.INFO, "File Processor received message from RabbitMQ")
            .unmarshal().json(JsonLibrary.Jackson, IntegrationRequest::class.java)
            .to("direct:file-processor")

        // ── CSV parsing sub-route ───────────────────────────────────────
        from("direct:file-parse-csv")
            .routeId("file-parse-csv")
            .log(LoggingLevel.INFO, "Parsing CSV file from: \${header.CamelFileUrl}")
            // Download the file from the provided URL
            .setBody(simple(""))
            .toD("http://\${header.CamelFileUrl}?bridgeEndpoint=true")
            // Parse CSV content into ContactRecord list
            .process(csvParserProcessor)
            // Validate parsed contacts
            .process(contactValidatorProcessor)
            // Build the response
            .process { exchange ->
                buildImportResponse(exchange)
            }

        // ── JSON parsing sub-route ──────────────────────────────────────
        from("direct:file-parse-json")
            .routeId("file-parse-json")
            .log(LoggingLevel.INFO, "Parsing JSON file from: \${header.CamelFileUrl}")
            // Download the file from the provided URL
            .setBody(simple(""))
            .toD("http://\${header.CamelFileUrl}?bridgeEndpoint=true")
            // Parse JSON content into ContactRecord list
            .process(jsonParserProcessor)
            // Validate parsed contacts
            .process(contactValidatorProcessor)
            // Build the response
            .process { exchange ->
                buildImportResponse(exchange)
            }
    }

    /**
     * Builds an [IntegrationResponse] summarising the file import results,
     * including the count of valid/invalid records.
     */
    private fun buildImportResponse(exchange: org.apache.camel.Exchange) {
        val request = exchange.getProperty("CamelOriginalRequest", IntegrationRequest::class.java)
            ?: IntegrationRequest(
                requestId = exchange.exchangeId,
                integrationName = "file-processor",
                action = "file-import",
                organizationId = ""
            )

        val validCount = exchange.getIn().getHeader("CamelValidCount", 0, Int::class.java)
        val invalidCount = exchange.getIn().getHeader("CamelInvalidCount", 0, Int::class.java)

        @Suppress("UNCHECKED_CAST")
        val contacts = exchange.getIn().body as? List<ContactRecord> ?: emptyList()

        val response = IntegrationResponse(
            requestId = request.requestId,
            integrationName = request.integrationName,
            status = if (invalidCount == 0) ResponseStatus.SUCCESS else ResponseStatus.PARTIAL,
            result = mapOf(
                "totalRecords" to (validCount + invalidCount),
                "importedCount" to validCount,
                "failedCount" to invalidCount,
                "contacts" to contacts
            ),
            metadata = ResponseMetadata(
                timestamp = Instant.now().toString()
            )
        )
        exchange.getIn().body = response
    }
}
