package io.botbat.camel.services

import io.botbat.camel.model.cdp.CdpProfile
import jakarta.enterprise.context.ApplicationScoped
import jakarta.inject.Inject
import org.eclipse.microprofile.config.inject.ConfigProperty
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.util.Base64
import com.fasterxml.jackson.databind.ObjectMapper
import com.fasterxml.jackson.module.kotlin.readValue

@ApplicationScoped
class UnomiClientService {

    @ConfigProperty(name = "botbat.unomi.base-url")
    lateinit var baseUrl: String

    @ConfigProperty(name = "botbat.unomi.username")
    lateinit var username: String

    @ConfigProperty(name = "botbat.unomi.password")
    lateinit var password: String

    private val httpClient = HttpClient.newHttpClient()
    private val objectMapper = ObjectMapper().findAndRegisterModules()

    private fun authHeader(): String {
        val encoded = Base64.getEncoder().encodeToString("$username:$password".toByteArray())
        return "Basic $encoded"
    }

    fun getProfile(profileId: String): CdpProfile? {
        val request = HttpRequest.newBuilder()
            .uri(URI.create("${baseUrl}profiles/$profileId"))
            .header("Authorization", authHeader())
            .header("Content-Type", "application/json")
            .GET()
            .build()
        val response = httpClient.send(request, HttpResponse.BodyHandlers.ofString())
        if (response.statusCode() != 200) return null
        return objectMapper.readValue(response.body())
    }

    fun upsertProfile(profile: CdpProfile): CdpProfile? {
        val body = objectMapper.writeValueAsString(profile)
        val request = HttpRequest.newBuilder()
            .uri(URI.create("${baseUrl}profiles"))
            .header("Authorization", authHeader())
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body))
            .build()
        val response = httpClient.send(request, HttpResponse.BodyHandlers.ofString())
        if (response.statusCode() !in 200..201) return null
        return objectMapper.readValue(response.body())
    }

    fun trackEvent(event: Map<String, Any?>): Boolean {
        val body = objectMapper.writeValueAsString(event)
        val request = HttpRequest.newBuilder()
            .uri(URI.create("${baseUrl}eventcollector"))
            .header("Authorization", authHeader())
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body))
            .build()
        val response = httpClient.send(request, HttpResponse.BodyHandlers.ofString())
        return response.statusCode() in 200..201
    }

    fun searchProfiles(condition: Map<String, Any?>, offset: Int = 0, limit: Int = 50): Map<String, Any?> {
        val searchData = mapOf("offset" to offset, "limit" to limit, "condition" to condition)
        val body = objectMapper.writeValueAsString(searchData)
        val request = HttpRequest.newBuilder()
            .uri(URI.create("${baseUrl}profiles/search"))
            .header("Authorization", authHeader())
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body))
            .build()
        val response = httpClient.send(request, HttpResponse.BodyHandlers.ofString())
        return objectMapper.readValue(response.body())
    }

    fun searchEvents(condition: Map<String, Any?>, offset: Int = 0, limit: Int = 50): Map<String, Any?> {
        val searchData = mapOf("offset" to offset, "limit" to limit, "condition" to condition)
        val body = objectMapper.writeValueAsString(searchData)
        val request = HttpRequest.newBuilder()
            .uri(URI.create("${baseUrl}events/search"))
            .header("Authorization", authHeader())
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body))
            .build()
        val response = httpClient.send(request, HttpResponse.BodyHandlers.ofString())
        return objectMapper.readValue(response.body())
    }
}
