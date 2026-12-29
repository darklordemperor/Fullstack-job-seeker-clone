package com.darklordempeor.jobsdb.domain.service;

import com.darklordempeor.jobsdb.domain.model.Notification;

public final class NotificationPreferenceRules {
    private NotificationPreferenceRules() {}

    public static boolean isAllowed(
            Notification.Kind kind,
            boolean applicationStatus,
            boolean interview,
            boolean offer,
            boolean message,
            boolean jobMatch) {
        if (kind == null) return true;
        return switch (kind) {
            case APPLICATION_MESSAGE -> message;
            case JOB_MATCH, COMPANY_JOB -> jobMatch;
            case NEW_APPLICATION, APPLICATION_STATUS -> applicationStatus;
            case INTERVIEW_PROPOSED, INTERVIEW_RESCHEDULED, INTERVIEW_CONFIRMED,
                 INTERVIEW_DECLINED, INTERVIEW_CANCELLED, INTERVIEW_COMPLETED,
                 INTERVIEW_NO_SHOW -> interview;
        };
    }
}
