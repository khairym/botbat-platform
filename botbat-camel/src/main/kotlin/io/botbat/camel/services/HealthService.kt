package io.botbat.camel.services

import jakarta.enterprise.context.ApplicationScoped
import org.eclipse.microprofile.health.HealthCheck
import org.eclipse.microprofile.health.HealthCheckResponse
import org.eclipse.microprofile.health.Readiness

@Readiness
@ApplicationScoped
class CamelRoutesHealthCheck : HealthCheck {
    override fun call(): HealthCheckResponse {
        return HealthCheckResponse.named("camel-routes")
            .up()
            .withData("service", "botbat-camel")
            .withData("version", "1.0.0")
            .build()
    }
}
