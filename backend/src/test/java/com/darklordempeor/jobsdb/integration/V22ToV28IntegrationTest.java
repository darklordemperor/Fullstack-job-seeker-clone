package com.darklordempeor.jobsdb.integration;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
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
class V22ToV28IntegrationTest {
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
    void exercisesV22ThroughV28EndpointsEndToEnd() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String empEmail = "emp-v28-" + suffix + "@example.com";
        String seekerEmail = "seeker-v28-" + suffix + "@example.com";

        Reply empReg = request("POST", "/api/auth/register/employer",
                Map.of("email", empEmail, "password", "StrongPass123!", "displayName", "V28 Tech " + suffix), null);
        assertThat(empReg.status()).isIn(200, 201);
        String empToken = empReg.data().path("accessToken").asText();
        String empId = jdbc.queryForObject("select id::text from users where email = ?", String.class, empEmail);

        Reply seekerReg = request("POST", "/api/auth/register/job-seeker",
                Map.of("email", seekerEmail, "password", "StrongPass123!", "displayName", "Seeker " + suffix), null);
        assertThat(seekerReg.status()).isIn(200, 201);
        String seekerToken = seekerReg.data().path("accessToken").asText();

        // V27 Company Highlights
        Reply highlights = request("PUT", "/api/employer/company/highlights",
                Map.of("industry", "FinTech", "companySize", "50-200", "foundedYear", 2020, "benefits", List.of("Remote", "Health Insurance")), empToken);
        assertThat(highlights.status()).isEqualTo(200);
        Reply publicHighlights = request("GET", "/api/companies/" + empId + "/highlights", null, null);
        assertThat(publicHighlights.status()).isEqualTo(200);
        assertThat(publicHighlights.data().path("industry").asText()).isEqualTo("FinTech");

        // V25 Job Templates
        Reply tpl = request("POST", "/api/employer/job-templates",
                Map.of("name", "Backend Std", "title", "Java Engineer", "description", "Build Spring Boot APIs"), empToken);
        assertThat(tpl.status()).isEqualTo(200);
        String tplId = tpl.data().path("id").asText();
        assertThat(request("GET", "/api/employer/job-templates", null, empToken).data().size()).isGreaterThanOrEqualTo(1);
        assertThat(request("DELETE", "/api/employer/job-templates/" + tplId, null, empToken).status()).isEqualTo(200);

        // V22 Job Lifecycle (Create, Renew, Expiring Soon, Clone)
        Reply jobRes = request("POST", "/api/jobs",
                Map.of("title", "V22 Role " + suffix, "description", "Lifecycle test", "location", "Bangkok", "salaryCurrency", "THB"), empToken);
        assertThat(jobRes.status()).isIn(200, 201);
        String jobId = jobRes.data().path("id").asText();
        assertThat(request("POST", "/api/employer/jobs/" + jobId + "/renew?days=5", null, empToken).status()).isEqualTo(200);
        assertThat(request("GET", "/api/employer/jobs/expiring-soon?days=7", null, empToken).data().toString()).contains(jobId);
        assertThat(request("POST", "/api/employer/jobs/" + jobId + "/clone", null, empToken).status()).isEqualTo(200);

        // V24 Candidate Links + V23 Tags/Notes + V26 Saved Job Notes + V28 Notification Preferences
        assertThat(request("PUT", "/api/job-seeker/links",
                Map.of("portfolioUrl", "https://me.dev", "githubUrl", "https://github.com/me"), seekerToken).status()).isEqualTo(200);
        Reply appRes = request("POST", "/api/applications", Map.of("jobId", jobId), seekerToken);
        assertThat(appRes.status()).isIn(200, 201);
        String appId = appRes.data().path("id").asText();

        assertThat(request("GET", "/api/employer/applications/" + appId + "/candidate-links", null, empToken)
                .data().path("portfolioUrl").asText()).isEqualTo("https://me.dev");
        assertThat(request("POST", "/api/employer/applications/" + appId + "/tags", Map.of("tag", "TopPick"), empToken).status()).isEqualTo(200);
        assertThat(request("GET", "/api/employer/jobs/" + jobId + "/tags", null, empToken).data().path(appId).toString()).contains("TopPick");

        assertThat(request("PUT", "/api/job-seeker/saved-jobs/" + jobId + "/note",
                Map.of("priority", "HIGH", "note", "Dream role"), seekerToken).status()).isEqualTo(200);
        assertThat(request("GET", "/api/job-seeker/saved-jobs/notes", null, seekerToken).data().toString()).contains("Dream role");

        assertThat(request("PUT", "/api/account/notification-preferences",
                Map.of("applicationStatus", true, "interview", true, "offer", true, "message", false, "jobMatch", true), seekerToken).status()).isEqualTo(200);
        assertThat(request("GET", "/api/account/notification-preferences", null, seekerToken).data().path("message").asBoolean()).isFalse();

        // Sitemap & Analytics CSV & Revoke all sessions
        var sitemap = mvc.perform(MockMvcRequestBuilders.get("/api/jobs/sitemap.xml")).andReturn().getResponse();
        assertThat(sitemap.getStatus()).isEqualTo(200);
        assertThat(sitemap.getContentAsString()).contains("/jobs/" + jobId);

        assertThat(request("POST", "/api/account/sessions/revoke-all", null, seekerToken).status()).isEqualTo(200);
    }
}
