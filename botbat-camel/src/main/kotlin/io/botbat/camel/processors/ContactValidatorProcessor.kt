package io.botbat.camel.processors

import io.botbat.camel.model.file.ContactRecord
import jakarta.enterprise.context.ApplicationScoped
import org.apache.camel.Exchange
import org.apache.camel.Processor
import org.slf4j.LoggerFactory

/**
 * Validates a list of [ContactRecord] objects, checking email format, phone format,
 * and required fields. After processing, each record's `valid` and `validationErrors`
 * fields are populated accordingly.
 *
 * Sets exchange headers:
 *   - `CamelValidCount`: number of records that passed validation
 *   - `CamelInvalidCount`: number of records that failed validation
 */
@ApplicationScoped
class ContactValidatorProcessor : Processor {

    private val log = LoggerFactory.getLogger(ContactValidatorProcessor::class.java)

    companion object {
        /** RFC 5322 simplified email regex. */
        private val EMAIL_REGEX = Regex(
            "^[A-Za-z0-9._%+\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}$"
        )

        /**
         * Phone regex: optional leading +, followed by digits, spaces, hyphens,
         * or parentheses. Requires at least 7 digit characters.
         */
        private val PHONE_REGEX = Regex(
            "^\\+?[\\d\\s\\-().]{7,20}$"
        )
    }

    @Throws(Exception::class)
    override fun process(exchange: Exchange) {
        @Suppress("UNCHECKED_CAST")
        val contacts = exchange.getIn().body as? List<ContactRecord>
            ?: throw IllegalArgumentException("Expected List<ContactRecord> on exchange body")

        log.info("Validating {} contact records", contacts.size)

        val validatedContacts = contacts.map { contact -> validateContact(contact) }

        val validCount = validatedContacts.count { it.valid }
        val invalidCount = validatedContacts.size - validCount

        log.info("Validation complete: {} valid, {} invalid out of {} total", validCount, invalidCount, validatedContacts.size)

        exchange.getIn().body = validatedContacts
        exchange.getIn().setHeader("CamelValidCount", validCount)
        exchange.getIn().setHeader("CamelInvalidCount", invalidCount)
    }

    /**
     * Validates a single [ContactRecord] and returns a copy with `valid` and
     * `validationErrors` fields populated.
     */
    private fun validateContact(contact: ContactRecord): ContactRecord {
        val errors = mutableListOf<String>()

        // Required field check: at least email or phone must be present
        if (contact.email.isNullOrBlank() && contact.phone.isNullOrBlank()) {
            errors.add("At least one of email or phone is required")
        }

        // Email format validation
        if (!contact.email.isNullOrBlank() && !EMAIL_REGEX.matches(contact.email)) {
            errors.add("Invalid email format: ${contact.email}")
        }

        // Phone format validation
        if (!contact.phone.isNullOrBlank() && !PHONE_REGEX.matches(contact.phone)) {
            errors.add("Invalid phone format: ${contact.phone}")
        }

        return contact.copy(
            valid = errors.isEmpty(),
            validationErrors = errors
        )
    }
}
