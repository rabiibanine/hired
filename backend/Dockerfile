# Hired backend: WildFly 42 (JDK 25) with the MySQL driver, the HiredDS datasource and hired.war.
# Built and started by compose.yaml in the repo root: docker compose up -d --build

# Stage 1: build hired.war and fetch the MySQL JDBC driver with Maven.
FROM maven:3.9-eclipse-temurin-25 AS build
ARG MYSQL_CONNECTOR_VERSION=26.10.0
WORKDIR /app
# Dependencies first: this layer is reused until pom.xml changes, so code-only rebuilds are fast.
COPY pom.xml .
RUN mvn -q -B dependency:go-offline \
 && mvn -q -B dependency:copy \
      -Dartifact=com.mysql:mysql-connector-j:${MYSQL_CONNECTOR_VERSION} \
      -DoutputDirectory=/app/driver \
 && mv /app/driver/mysql-connector-j-*.jar /app/driver/mysql-connector-j.jar
COPY src ./src
RUN mvn -q -B clean package

# Stage 2: WildFly configured by a CLI script, with the WAR deployed.
# The image runs as the "jboss" user, so copied files are given to that user.
FROM quay.io/wildfly/wildfly:42.0.1.Final-jdk25
COPY --chown=jboss:jboss --from=build /app/driver/mysql-connector-j.jar /tmp/mysql-connector-j.jar
COPY --chown=jboss:jboss docker/configure-wildfly.cli /tmp/configure-wildfly.cli
# Runs once at build time against an offline (embedded) server; the result is saved in standalone.xml.
RUN /opt/jboss/wildfly/bin/jboss-cli.sh --file=/tmp/configure-wildfly.cli \
 && rm -rf /opt/jboss/wildfly/standalone/configuration/standalone_xml_history \
 && rm /tmp/configure-wildfly.cli /tmp/mysql-connector-j.jar
# hired.war is served at /hired, so the API base is http://localhost:8080/hired/api.
COPY --chown=jboss:jboss --from=build /app/target/hired.war /opt/jboss/wildfly/standalone/deployments/hired.war
