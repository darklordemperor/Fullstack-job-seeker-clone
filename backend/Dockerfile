FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B dependency:go-offline
COPY src ./src
RUN mvn -B package -DskipTests \
    && cp target/jobsdb-*.jar target/app.jar \
    && java -Djarmode=tools -jar target/app.jar extract --layers --destination target/extracted

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S jobsdb && adduser -S jobsdb -G jobsdb \
    && mkdir -p /app/uploads \
    && chown -R jobsdb:jobsdb /app

COPY --from=build --chown=jobsdb:jobsdb /app/target/extracted/dependencies/ ./
COPY --from=build --chown=jobsdb:jobsdb /app/target/extracted/spring-boot-loader/ ./
COPY --from=build --chown=jobsdb:jobsdb /app/target/extracted/snapshot-dependencies/ ./
COPY --from=build --chown=jobsdb:jobsdb /app/target/extracted/application/ ./

USER jobsdb

ENV JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -XX:+ExitOnOutOfMemoryError"
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8080/actuator/health/readiness || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
