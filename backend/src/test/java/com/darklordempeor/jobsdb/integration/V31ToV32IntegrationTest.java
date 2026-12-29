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
class V31ToV32IntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired ObjectMapper json;

    record Reply(int status, String raw, JsonNode body) {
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
        return new Reply(response.getStatus(), raw, parsed);
    }

    @Test
    void exercisesV31CompanyReviewsV32AnnouncementsAndRssFeed() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        String seekerEmail = "seeker-v32-" + suffix + "@example.com";

        Reply seekerReg = request("POST", "/api/auth/register/job-seeker",
                Map.of("email", seekerEmail, "password", "StrongPass123!", "displayName", "Seeker " + suffix), null);
        assertThat(seekerReg.status()).isIn(200, 201);
        String seekerToken = seekerReg.data().path("accessToken").asText();

        Reply adminLogin = request("POST", "/api/auth/login",
                Map.of("email", "admin@jobsdb.local", "password", "password"), null);
        assertThat(adminLogin.status()).isEqualTo(200);
        String adminToken = adminLogin.data().path("accessToken").asText();

        String employerId = jdbc.queryForObject(
                "select user_id::text from employer_profiles where trim(coalesce(company_name, '')) <> '' limit 1",
                String.class);
        assertThat(employerId).isNotBlank();

        // 1. V31 Company Reviews: upsert, read publicly, delete own
        Reply savedReview = request("PUT", "/api/job-seeker/companies/" + employerId + "/reviews",
                Map.of("rating", 5, "title", "Supportive engineering team", "pros", "Good mentoring", "cons", "Busy sprints"),
                seekerToken);
        assertThat(savedReview.status()).isEqualTo(200);
        assertThat(savedReview.data().path("rating").asInt()).isEqualTo(5);

        Reply publicReviews = request("GET", "/api/companies/" + employerId + "/reviews", null, null);
        assertThat(publicReviews.status()).isEqualTo(200);
        assertThat(publicReviews.data().path("reviewCount").asLong()).isGreaterThanOrEqualTo(1);

        Reply deletedReview = request("DELETE", "/api/job-seeker/companies/" + employerId + "/reviews", null, seekerToken);
        assertThat(deletedReview.status()).isEqualTo(200);

        // 2. V32 Platform Announcements: create, read active publicly, deactivate
        Reply created = request("POST", "/api/admin/announcements",
                Map.of("title", "Scheduled maintenance", "message", "Brief deploy tonight", "severity", "MAINTENANCE"),
                adminToken);
        assertThat(created.status()).isEqualTo(200);
        String announcementId = created.data().path("id").asText();

        Reply active = request("GET", "/api/announcements/active", null, null);
        assertThat(active.status()).isEqualTo(200);
        assertThat(active.raw()).contains(announcementId);

        Reply deactivated = request("DELETE", "/api/admin/announcements/" + announcementId, null, adminToken);
        assertThat(deactivated.status()).isEqualTo(200);

        // 3. Public RSS 2.0 Feed
        Reply rss = request("GET", "/api/jobs/feed.xml", null, null);
        assertThat(rss.status()).isEqualTo(200);
        assertThat(rss.raw()).contains("<rss version=\"2.0\">").contains("<channel>");
    }
}
