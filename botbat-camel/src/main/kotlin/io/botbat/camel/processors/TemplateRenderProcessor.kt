package io.botbat.camel.processors

import jakarta.enterprise.context.ApplicationScoped
import org.apache.camel.Exchange
import org.apache.camel.Processor
import org.slf4j.LoggerFactory

/**
 * Camel Processor that performs template variable interpolation.
 *
 * Replaces `{{variableName}}` placeholders in a template string with values
 * from a variables map. Supports nested property access such as
 * `{{contact.firstName}}` by traversing nested maps.
 *
 * Template source (in order of priority):
 *   1. Exchange header `CamelTemplate`
 *   2. Exchange body (cast to String)
 *
 * Variables source:
 *   - Exchange header `CamelTemplateVariables` (expected as `Map<String, Any?>`)
 *
 * Strict mode (header `CamelStrictTemplate`):
 *   - `true`: unresolved placeholders are replaced with an empty string
 *   - `false` (default): unresolved placeholders are left as-is
 *
 * The rendered result is set as the exchange body.
 */
@ApplicationScoped
class TemplateRenderProcessor : Processor {

    private val log = LoggerFactory.getLogger(TemplateRenderProcessor::class.java)

    companion object {
        /** Regex matching `{{variableName}}` or `{{nested.property.path}}` */
        private val PLACEHOLDER_PATTERN = Regex("\\{\\{\\s*([a-zA-Z0-9_.]+)\\s*}}")
    }

    @Throws(Exception::class)
    override fun process(exchange: Exchange) {
        val template = resolveTemplate(exchange)

        if (template.isNullOrEmpty()) {
            log.warn("No template found on exchange [{}], skipping rendering", exchange.exchangeId)
            return
        }

        @Suppress("UNCHECKED_CAST")
        val variables: Map<String, Any?> =
            exchange.getIn().getHeader("CamelTemplateVariables", Map::class.java) as? Map<String, Any?>
                ?: emptyMap()

        val strictMode = exchange.getIn().getHeader("CamelStrictTemplate", false, Boolean::class.java)

        val rendered = render(template, variables, strictMode)

        exchange.getIn().body = rendered

        log.debug(
            "Template rendered for exchange [{}]: {} placeholders processed",
            exchange.exchangeId,
            countPlaceholders(template)
        )
    }

    /**
     * Resolves the template string from the exchange header or body.
     */
    private fun resolveTemplate(exchange: Exchange): String? {
        val headerTemplate = exchange.getIn().getHeader("CamelTemplate", String::class.java)
        if (!headerTemplate.isNullOrEmpty()) {
            return headerTemplate
        }

        val body = exchange.getIn().body
        if (body is String) {
            return body
        }

        return null
    }

    /**
     * Renders the template by replacing all `{{...}}` placeholders with the
     * corresponding values from the variables map.
     */
    private fun render(template: String, variables: Map<String, Any?>, strictMode: Boolean): String {
        return PLACEHOLDER_PATTERN.replace(template) { matchResult ->
            val path = matchResult.groupValues[1].trim()
            val resolved = resolveNestedValue(path, variables)

            when {
                resolved != null -> resolved.toString()
                strictMode -> ""
                else -> matchResult.value // leave placeholder as-is
            }
        }
    }

    /**
     * Resolves a dotted property path (e.g., "contact.firstName") against a
     * nested map structure.
     *
     * @param path    The dot-separated property path
     * @param context The root variables map
     * @return The resolved value, or null if any segment is unresolvable
     */
    @Suppress("UNCHECKED_CAST")
    private fun resolveNestedValue(path: String, context: Map<String, Any?>): Any? {
        val segments = path.split(".")
        var current: Any? = context

        for (segment in segments) {
            if (current is Map<*, *>) {
                current = (current as Map<String, Any?>)[segment]
            } else {
                return null
            }
        }

        return current
    }

    /**
     * Counts the number of placeholders in the template for logging purposes.
     */
    private fun countPlaceholders(template: String): Int {
        return PLACEHOLDER_PATTERN.findAll(template).count()
    }
}
