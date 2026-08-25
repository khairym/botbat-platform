package io.botbat.camel.processors

import io.botbat.camel.model.file.ContactRecord
import jakarta.enterprise.context.ApplicationScoped
import org.apache.camel.Exchange
import org.apache.camel.Processor
import org.slf4j.LoggerFactory

/**
 * Parses CSV content from the exchange body into a list of [ContactRecord] objects.
 *
 * Expects:
 *   - Exchange body: CSV content as a [String]
 *   - Header `CamelFileMappings`: [Map]<String, String> mapping CSV column names
 *     to [ContactRecord] field names (e.g. "Email Address" -> "email")
 *   - Header `CamelFileSkipHeader`: [Boolean] indicating whether to skip the first row
 *
 * After processing, the exchange body is set to a `List<ContactRecord>`.
 */
@ApplicationScoped
class CsvParserProcessor : Processor {

    private val log = LoggerFactory.getLogger(CsvParserProcessor::class.java)

    companion object {
        private val KNOWN_FIELDS = setOf("firstName", "lastName", "email", "phone")
    }

    @Throws(Exception::class)
    override fun process(exchange: Exchange) {
        val csvContent = exchange.getIn().getBody(String::class.java)
            ?: throw IllegalArgumentException("CSV content is null")

        @Suppress("UNCHECKED_CAST")
        val mappings = exchange.getIn().getHeader("CamelFileMappings", emptyMap<String, String>()) as Map<String, String>
        val skipHeader = exchange.getIn().getHeader("CamelFileSkipHeader", true, Boolean::class.java)

        val lines = csvContent.lines().filter { it.isNotBlank() }
        if (lines.isEmpty()) {
            log.warn("CSV content is empty")
            exchange.getIn().body = emptyList<ContactRecord>()
            return
        }

        val headerRow = lines.first().split(",").map { it.trim().removeSurrounding("\"") }
        val dataLines = if (skipHeader) lines.drop(1) else lines

        log.info("Parsing CSV: {} data rows, {} columns, {} mappings", dataLines.size, headerRow.size, mappings.size)

        val contacts = dataLines.mapNotNull { line ->
            try {
                parseCsvLine(line, headerRow, mappings)
            } catch (e: Exception) {
                log.warn("Failed to parse CSV row: {}", e.message)
                null
            }
        }

        log.info("Parsed {} contacts from CSV", contacts.size)
        exchange.getIn().body = contacts
    }

    /**
     * Parses a single CSV line into a [ContactRecord] using the header row
     * and column-to-field mappings.
     */
    private fun parseCsvLine(
        line: String,
        headerRow: List<String>,
        mappings: Map<String, String>
    ): ContactRecord {
        val values = splitCsvLine(line)
        val fieldMap = mutableMapOf<String, Any?>()

        for ((index, columnName) in headerRow.withIndex()) {
            if (index >= values.size) break
            val value = values[index].trim().removeSurrounding("\"")

            // Resolve the target field name from mappings, or fall back to the column name itself
            val fieldName = mappings[columnName] ?: columnName
            fieldMap[fieldName] = value
        }

        // Extract known fields; everything else goes into properties
        val extraProperties = fieldMap.filterKeys { it !in KNOWN_FIELDS }

        return ContactRecord(
            firstName = fieldMap["firstName"] as? String,
            lastName = fieldMap["lastName"] as? String,
            email = fieldMap["email"] as? String,
            phone = fieldMap["phone"] as? String,
            properties = extraProperties
        )
    }

    /**
     * Splits a CSV line respecting quoted fields that may contain commas.
     */
    private fun splitCsvLine(line: String): List<String> {
        val result = mutableListOf<String>()
        val current = StringBuilder()
        var insideQuotes = false

        for (char in line) {
            when {
                char == '"' -> insideQuotes = !insideQuotes
                char == ',' && !insideQuotes -> {
                    result.add(current.toString())
                    current.clear()
                }
                else -> current.append(char)
            }
        }
        result.add(current.toString())
        return result
    }
}
