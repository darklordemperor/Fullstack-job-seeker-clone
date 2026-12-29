package com.darklordempeor.jobsdb.interfaces.dto.request;

import com.darklordempeor.jobsdb.domain.model.ScreeningQuestion;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public record ScreeningQuestionsRequest(
        @NotNull @Size(max = 15) List<@Valid QuestionItem> questions) {

    public record QuestionItem(
            UUID id,
            @NotBlank @Size(max = 500) String prompt,
            @NotNull ScreeningQuestion.Kind kind,
            List<String> options,
            boolean required,
            @Size(max = 255) String knockoutAnswer) {}
}
