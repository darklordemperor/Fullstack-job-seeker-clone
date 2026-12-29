package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.screening.ScreeningUseCase;
import com.darklordempeor.jobsdb.domain.model.ScreeningQuestion;
import com.darklordempeor.jobsdb.interfaces.dto.request.ScreeningAnswersRequest;
import com.darklordempeor.jobsdb.interfaces.dto.request.ScreeningQuestionsRequest;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Screening Questions", description = "Job-specific screening questions and immutable application answers")
public class ScreeningController {
    private final ScreeningUseCase screening;

    public ScreeningController(ScreeningUseCase screening) {
        this.screening = screening;
    }

    @GetMapping("/api/jobs/{jobId}/screening-questions")
    @Operation(summary = "List public screening questions for a job")
    public ApiResponse<List<ScreeningQuestion.Question>> publicQuestions(@PathVariable UUID jobId) {
        return ApiResponse.success(screening.publicQuestions(jobId), "Screening questions loaded");
    }

    @PutMapping("/api/employer/jobs/{jobId}/screening-questions")
    @Operation(summary = "Replace screening questions for an owned job")
    public ApiResponse<List<ScreeningQuestion.Question>> saveQuestions(
            Principal principal,
            @PathVariable UUID jobId,
            @Valid @RequestBody ScreeningQuestionsRequest request) {
        List<ScreeningQuestion.Question> mapped = request.questions().stream()
                .map(q -> new ScreeningQuestion.Question(q.id(), jobId, 0, q.prompt(), q.kind(), q.options(), q.required(), q.knockoutAnswer()))
                .toList();
        return ApiResponse.success(screening.saveQuestions(UUID.fromString(principal.getName()), jobId, mapped), "Screening questions saved");
    }

    @PostMapping("/api/job-seeker/applications/{applicationId}/screening-answers")
    @Operation(summary = "Submit screening answers for the candidate's own application")
    public ApiResponse<List<ScreeningQuestion.Answer>> submitAnswers(
            Principal principal,
            @PathVariable UUID applicationId,
            @Valid @RequestBody ScreeningAnswersRequest request) {
        return ApiResponse.success(
                screening.submitAnswers(UUID.fromString(principal.getName()), applicationId, request.answers()),
                "Screening answers saved");
    }

    @GetMapping("/api/job-seeker/applications/{applicationId}/screening-answers")
    @Operation(summary = "View candidate's submitted screening answers")
    public ApiResponse<List<ScreeningQuestion.Answer>> candidateAnswers(Principal principal, @PathVariable UUID applicationId) {
        return ApiResponse.success(screening.candidateAnswers(UUID.fromString(principal.getName()), applicationId), "Screening answers loaded");
    }

    @GetMapping("/api/employer/applications/{applicationId}/screening-answers")
    @Operation(summary = "View screening answers for an owned job's application")
    public ApiResponse<List<ScreeningQuestion.Answer>> employerAnswers(Principal principal, @PathVariable UUID applicationId) {
        return ApiResponse.success(screening.employerAnswers(UUID.fromString(principal.getName()), applicationId), "Screening answers loaded");
    }
}
