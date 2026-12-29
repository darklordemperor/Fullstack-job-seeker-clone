package com.darklordempeor.jobsdb.application.model;

public final class RetentionModels {
    private RetentionModels() {}

    public record RetentionSummary(
            int deletedRefreshTokens,
            int deletedAccountActions,
            int deletedOutboxEmails) {
        public int totalDeleted() {
            return deletedRefreshTokens + deletedAccountActions + deletedOutboxEmails;
        }
    }
}
