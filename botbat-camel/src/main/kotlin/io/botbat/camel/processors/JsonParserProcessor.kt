package io.botbat.camel.processors

import com.fasterxml.jackson.databind.ObjectMapper
import com.fasterxml.jackson.module.kotlin.readValue
import io.botbat.camel.model.file.ContactRecord
import jakarta.enterprise.context.ApplicationScoped
import org.apache.camel.Exchange
import org.apache.camel.Processor
import org.slf4j.LoggerFactory

/**
 * Parses JSON array content from the exchange body into a list of [ContactRecord] objects.
 *
 * Expects:
 *   - Exchange body: JSON array content as a [String]
 *   - Header `CamelFileMappings`: [Map]<String, String> mapping JSON field names
 *     to [ContactRecord] field names (e.g. "email_address" -> "email")
 *
 * After processing, the exchange body is set to a `List<ContactRecord>`.
 */
@ApplicationScoped
class JsonParserProcessor : Processor {

    private val log = LoggerFactory.getLogger(JsonParserProcessor::class.java)
    private val objectMapper = ObjectMapper().findAndRegisterModules()

    companion object {
        private val KNOWN_FIELDS = setOf("firstName", "lastName", "email", "phone")
    }

    @Throws(Exception::class)
    override fun process(exchange: Exchange) {
        val jsonContent = exchange.getIn().getBody(String::class.java)
            ?: throw IllegalArgumentException("JSON content is null")

        @Suppress("UNCHECKED_CAST")
        val mappings = exchange.getIn().getHeader("CamelFileMappings", emptyMap<String, String>()) as Map<String, String>

        val rawEntries: List<Map<String, Any?>> = objectMapper.readValue(jsonContent)

        log.info("Parsing JSON: {} entries, {} mappings", rawEntries.size, mappings.size)

        val contacts = rawEntries.mapNotNull { entry ->
            try {
                mapEntryToContactRecord(entry, mappings)
            } catch (e: Exception) {
                log.warn("Failed to parse JSON entry: {}", e.message)
                null
            }
        }

        log.info("Parsed {} contacts from JSON", contacts.size)
        exchange.getIn().body = contacts
    }

    /**
     * Maps a single JSON object entry to a [ContactRecord] using the field mappings.
     */
    private fun mapEntryToContactRecord(
        entry: Map<String, Any?>,
        mappings: Map<String, String>
    ): ContactRecord {
        val fieldMap = mutableMapOf<String, Any?>()

        for ((key, value) in entry) {
            // Resolve the target field name from mappings, or fall back to the key itself
            val fieldName = mappings[key] ?: key
            fieldMap[fieldName] = value
        }

        // Extract known fields; everything else goes into properties
        val extraProperties = fieldMap.filterKeys { it !in KNOWN_FIELDS }

        return ContactRecord(
            firstName = fieldMap["firstName"]?.toString(),
            lastName = fieldMap["lastName"]?.toString(),
            email = fieldMap["email"]?.toString(),
            phone = fieldMap["phone"]?.toString(),
            properties = extraProperties
        )
    }
}
