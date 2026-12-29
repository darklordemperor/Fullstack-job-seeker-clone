package com.darklordempeor.jobsdb.domain.service;

import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.model.ScreeningQuestion;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class ScreeningRules {
    public static final int MAX_QUESTIONS_PER_JOB = 15;
    public static final int MAX_ANSWER_LENGTH = 1000;

    private ScreeningRules() {}

    public static List<ScreeningQuestion.Question> normalizeQuestions(UUID jobId, List<ScreeningQuestion.Question> raw) {
        if (raw == null || raw.isEmpty()) {
            return List.of();
        }
        if (raw.size() > MAX_QUESTIONS_PER_JOB) {
            throw new DomainException("A job can have at most " + MAX_QUESTIONS_PER_JOB + " screening questions");
        }
        List<ScreeningQuestion.Question> normalized = new ArrayList<>();
        for (int i = 0; i < raw.size(); i++) {
            ScreeningQuestion.Question q = raw.get(i);
            if (q.prompt() == null || q.prompt().isBlank() || q.prompt().trim().length() > 500) {
                throw new DomainException("Screening question prompt must be between 1 and 500 characters");
            }
            if (q.kind() == null) {
                throw new DomainException("Screening question kind is required");
            }
            List<String> options = q.options() == null ? List.of() : q.options().stream()
                    .filter(o -> o != null && !o.isBlank())
                    .map(String::trim)
                    .distinct()
                    .toList();
            if (q.kind() == ScreeningQuestion.Kind.SINGLE_CHOICE && options.size() < 2) {
                throw new DomainException("Single-choice screening questions require at least 2 options");
            }
            if (q.kind() == ScreeningQuestion.Kind.YES_NO) {
                options = List.of("YES", "NO");
            }
            String knockout = q.knockoutAnswer() == null || q.knockoutAnswer().isBlank() ? null : q.knockoutAnswer().trim();
            normalized.add(new ScreeningQuestion.Question(
                    q.id() == null ? UUID.randomUUID() : q.id(),
                    jobId,
                    i,
                    q.prompt().trim(),
                    q.kind(),
                    options,
                    q.required(),
                    knockout));
        }
        return normalized;
    }

    public static List<ScreeningQuestion.Answer> evaluateAnswers(
            UUID applicationId,
            List<ScreeningQuestion.Question> questions,
            Map<UUID, String> submitted,
            Instant now) {
        List<ScreeningQuestion.Answer> results = new ArrayList<>();
        Map<UUID, String> safeSubmitted = submitted == null ? Map.of() : submitted;
        for (ScreeningQuestion.Question q : questions) {
            String rawAnswer = safeSubmitted.get(q.id());
            String trimmed = rawAnswer == null ? "" : rawAnswer.trim();
            if (q.required() && trimmed.isEmpty()) {
                throw new DomainException("Answer required for screening question: " + q.prompt());
            }
            if (trimmed.isEmpty()) {
                continue;
            }
            if (trimmed.length() > MAX_ANSWER_LENGTH) {
                throw new DomainException("Screening answer exceeds maximum length");
            }
            if (q.kind() == ScreeningQuestion.Kind.YES_NO && !trimmed.equalsIgnoreCase("YES") && !trimmed.equalsIgnoreCase("NO")) {
                throw new DomainException("YES_NO question requires YES or NO");
            }
            if (q.kind() == ScreeningQuestion.Kind.SINGLE_CHOICE && !q.options().contains(trimmed)) {
                throw new DomainException("Answer must match one of the configured options");
            }
            boolean knockout = q.knockoutAnswer() != null && q.knockoutAnswer().equalsIgnoreCase(trimmed);
            results.add(new ScreeningQuestion.Answer(
                    UUID.randomUUID(),
                    applicationId,
                    q.id(),
                    q.prompt(),
                    trimmed,
                    knockout,
                    now));
        }
        return results;
    }
}
