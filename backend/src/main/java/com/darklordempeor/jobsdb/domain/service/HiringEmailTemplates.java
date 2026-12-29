package com.darklordempeor.jobsdb.domain.service;

public final class HiringEmailTemplates {
    private HiringEmailTemplates() {}

    public record RenderedEmail(String subject, String body) {}

    public static RenderedEmail interviewProposed(String jobTitle, String interviewUrl) {
        String safeTitle = sanitizeHeader(jobTitle);
        return new RenderedEmail(
                "Interview invitation: " + safeTitle,
                "You have received new interview time proposals for " + safeTitle
                        + ".\n\nReview and respond here:\n" + interviewUrl);
    }

    public static RenderedEmail interviewConfirmed(String jobTitle, String interviewUrl) {
        String safeTitle = sanitizeHeader(jobTitle);
        return new RenderedEmail(
                "Interview confirmed: " + safeTitle,
                "Your interview for " + safeTitle
                        + " has been confirmed.\n\nView schedule details and download calendar invite:\n" + interviewUrl);
    }

    public static RenderedEmail offerSent(String jobTitle, String salarySummary, String applicationUrl) {
        String safeTitle = sanitizeHeader(jobTitle);
        return new RenderedEmail(
                "Job offer received: " + safeTitle,
                "You received a formal job offer for " + safeTitle + " (" + sanitizeHeader(salarySummary) + ")."
                        + "\n\nReview the full terms and respond here:\n" + applicationUrl);
    }

    public static RenderedEmail offerResponded(String jobTitle, boolean accepted, String applicantUrl) {
        String safeTitle = sanitizeHeader(jobTitle);
        String verb = accepted ? "accepted" : "declined";
        return new RenderedEmail(
                "Job offer " + verb + ": " + safeTitle,
                "A candidate has " + verb + " your job offer for " + safeTitle
                        + ".\n\nOpen the applicant workspace:\n" + applicantUrl);
    }

    static String sanitizeHeader(String raw) {
        if (raw == null || raw.isBlank()) {
            return "Job opportunity";
        }
        return raw.replaceAll("[\\r\\n]+", " ").trim();
    }
}
