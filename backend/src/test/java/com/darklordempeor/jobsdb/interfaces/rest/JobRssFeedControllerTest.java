package com.darklordempeor.jobsdb.interfaces.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.usecase.employer.JobQueryUseCase;
import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.PageResult;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

class JobRssFeedControllerTest {

    @Test
    void buildsEscapedRssFeedXml() {
        JobQueryUseCase useCase = mock(JobQueryUseCase.class);
        Job job = Job.builder()
                .id(UUID.randomUUID())
                .title("Senior Java & Spring <Lead>")
                .description("Build scalable APIs & services")
                .createdAt(Instant.parse("2026-05-01T10:00:00Z"))
                .build();
        when(useCase.browse(eq(0), eq(8), any())).thenReturn(new PageResult<>(List.of(job), 1, 1, 0));

        JobRssFeedController controller = new JobRssFeedController(useCase, "https://jobsdb.local/");
        ResponseEntity<String> response = controller.feed("java", "Bangkok");

        assertThat(response.getStatusCode().value()).isEqualTo(200);
        assertThat(response.getHeaders().getCacheControl()).contains("max-age=300");
        assertThat(response.getBody())
                .contains("<rss version=\"2.0\">")
                .contains("Senior Java &amp; Spring &lt;Lead&gt;")
                .contains("https://jobsdb.local/jobs/" + job.getId());
    }
}
