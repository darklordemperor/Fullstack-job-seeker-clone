package com.darklordempeor.jobsdb.domain.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.darklordempeor.jobsdb.domain.model.Notification.Kind;
import org.junit.jupiter.api.Test;

class NotificationPreferenceRulesTest {
    @Test
    void mapsEveryNotificationKindToItsCategoryPreference() {
        assertThat(NotificationPreferenceRules.isAllowed(null, false, false, false, false, false)).isTrue();
        assertThat(NotificationPreferenceRules.isAllowed(Kind.APPLICATION_MESSAGE, true, true, true, false, true)).isFalse();
        assertThat(NotificationPreferenceRules.isAllowed(Kind.JOB_MATCH, true, true, true, true, false)).isFalse();
        assertThat(NotificationPreferenceRules.isAllowed(Kind.COMPANY_JOB, true, true, true, true, false)).isFalse();
        assertThat(NotificationPreferenceRules.isAllowed(Kind.NEW_APPLICATION, false, true, true, true, true)).isFalse();
        assertThat(NotificationPreferenceRules.isAllowed(Kind.APPLICATION_STATUS, false, true, true, true, true)).isFalse();
        assertThat(NotificationPreferenceRules.isAllowed(Kind.INTERVIEW_PROPOSED, true, false, true, true, true)).isFalse();
        assertThat(NotificationPreferenceRules.isAllowed(Kind.INTERVIEW_CONFIRMED, true, true, false, false, false)).isTrue();
    }
}
