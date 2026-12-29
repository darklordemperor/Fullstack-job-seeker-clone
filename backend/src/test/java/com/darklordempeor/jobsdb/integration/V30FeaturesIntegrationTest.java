package com.darklordempeor.jobsdb.integration;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@EnabledIfEnvironmentVariable(named = "JOBSDB_INTEGRATION_TESTS", matches = "true")
@AutoConfigureMockMvc
@SpringBootTest(properties = {
        "spring.datasource.url=${TEST_DATABASE_URL:jdbc:postgresql://127.0.0.1:55439/jobsdb_test}",
        "spring.datasource.username=${TEST_DATABASE_USER:jobsdb}",
        "spring.datasource.password=${TEST_DATABASE_PASSWORD:}",
        "jwt.secret=integration-test-key-only-not-for-production-at-least-64-characters",
        "account.mail-enabled=false"
})
class V30FeaturesIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired ObjectMapper json;

    record Reply(int status, JsonNode body) {
        JsonNode data() { return body.path("data"); }
    }

    private Reply request(String method, String path, Object body, String access) throws Exception {
        assertThat(jdbc.queryForObject("select current_database()", String.class)).isEqualTo("jobsdb_test");
        var builder = MockMvcRequestBuilders.request(HttpMethod.valueOf(method), path).contentType("application/json");
        if (access != null) builder.header("Authorization", "Bearer " + access);
        if (body != null) builder.content(json.writeValueAsString(body));
        var response = mvc.perform(builder).andReturn().getResponse();
        String raw = response.getContentAsString();
        JsonNode parsed = raw.isBlank() || !raw.trim().startsWith("{") ? json.createObjectNode() : json.readTree(raw);
        return new Reply(response.getStatus(), parsed);
    }

    @Test
    void exercisesV30ReportsInsightsSimilarAndRetentionEndpoints() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String seekerEmail = "seeker-v30-" + suffix + "@example.com";

        Reply seekerReg = request("POST", "/api/auth/register/job-seeker",
                Map.of("email", seekerEmail, "password", "StrongPass123!", "displayName", "Seeker " + suffix), null);
        assertThat(seekerReg.status()).isIn(200, 201);
        String seekerToken = seekerReg.data().path("accessToken").asText();

        Reply adminLogin = request("POST", "/api/auth/login",
                Map.of("email", "admin@jobsdb.local", "password", "password"), null);
        assertThat(adminLogin.status()).isEqualTo(200);
        String adminToken = adminLogin.data().path("accessToken").asText();

        String activeJobId = jdbc.queryForObject(
                "select id::text from jobs where status = 'ACTIVE' order by created_at desc limit 1", String.class);
        assertThat(activeJobId).isNotBlank();

        // 1. Salary Insights
        Reply insights = request("GET", "/api/jobs/" + activeJobId + "/salary-insights", null, null);
        assertThat(insights.status()).isEqualTo(200);
        assertThat(insights.data().path("sampleSize").asLong()).isGreaterThan(0);

        // 2. Similar Jobs
        Reply similar = request("GET", "/api/jobs/" + activeJobId + "/similar?limit=4", null, null);
        assertThat(similar.status()).isEqualTo(200);
        assertThat(similar.data().isArray()).isTrue();
        assertThat(similar.data().size()).isBetween(1, 4);

        // 3. Submit Job Report + Duplicate Conflict
        Reply report = request("POST", "/api/jobs/" + activeJobId + "/reports",
                Map.of("reason", "INACCURATE", "details", "Salary band typo"), seekerToken);
        assertThat(report.status()).isEqualTo(200);
        String reportId = report.data().path("id").asText();
        assertThat(reportId).isNotBlank();

        Reply duplicate = request("POST", "/api/jobs/" + activeJobId + "/reports",
                Map.of("reason", "SPAM", "details", "Second attempt"), seekerToken);
        assertThat(duplicate.status()).isEqualTo(409);

        // 4. Admin list & dismiss report
        Reply list = request("GET", "/api/admin/reports?status=OPEN", null, adminToken);
        assertThat(list.status()).isEqualTo(200);
        assertThat(list.data().toString()).contains(reportId);

        Reply resolved = request("PATCH", "/api/admin/reports/" + reportId,
                Map.of("action", "DISMISS", "resolutionNote", "Verified legitimate"), adminToken);
        assertThat(resolved.status()).isEqualTo(200);
        assertThat(resolved.data().path("status").asText()).isEqualTo("DISMISSED");

        // 5. Admin manual DB retention cleanup
        Reply cleanup = request("POST", "/api/admin/metrics/retention-cleanup", null, adminToken);
        assertThat(cleanup.status()).isEqualTo(200);
        assertThat(cleanup.data().has("deletedRefreshTokens")).isTrue();
        assertThat(cleanup.data().has("deletedAccountActions")).isTrue();
        assertThat(cleanup.data().has("deletedOutboxEmails")).isTrue();
    }
}
