# =============================================================================
# Stage 1: Build
# =============================================================================
FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /app

# Copy POM and resolve dependencies first (layer caching)
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy source and build
COPY src ./src
RUN mvn package -DskipTests -Dquarkus.package.type=fast-jar

# =============================================================================
# Stage 2: Runtime
# =============================================================================
FROM eclipse-temurin:21-jre-alpine

ARG APP_DIR=/app

WORKDIR ${APP_DIR}

# Copy the Quarkus fast-jar output
COPY --from=build /app/target/quarkus-app/ ${APP_DIR}/

EXPOSE 8085

ENTRYPOINT ["java", "-jar", "quarkus-run.jar"]
