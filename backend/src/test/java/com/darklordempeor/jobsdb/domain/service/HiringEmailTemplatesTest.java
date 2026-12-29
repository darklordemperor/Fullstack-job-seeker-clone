package com.darklordempeor.jobsdb.domain.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class HiringEmailTemplatesTest {
    @Test
    void rendersInterviewAndOfferTemplatesAndStripsHeaderNewlines() {
        var proposed = HiringEmailTemplates.interviewProposed("Senior\r\nEngineer", "https://app.local/interviews/1");
        assertEquals("Interview invitation: Senior Engineer", proposed.subject());
        assertFalse(proposed.subject().contains("\n"));
        assertTrue(proposed.body().contains("https://app.local/interviews/1"));

        var confirmed = HiringEmailTemplates.interviewConfirmed("Backend Dev", "https://app.local/interviews/2");
        assertTrue(confirmed.subject().contains("confirmed"));

        var offer = HiringEmailTemplates.offerSent("Lead Dev", "120,000 THB", "https://app.local/applications/1");
        assertTrue(offer.body().contains("120,000 THB"));

        var accepted = HiringEmailTemplates.offerResponded("Lead Dev", true, "https://app.local/applicants/1");
        assertTrue(accepted.subject().contains("accepted"));
        var declined = HiringEmailTemplates.offerResponded("Lead Dev", false, "https://app.local/applicants/1");
        assertTrue(declined.subject().contains("declined"));

        assertEquals("Job opportunity", HiringEmailTemplates.sanitizeHeader(null));
        assertEquals("Job opportunity", HiringEmailTemplates.sanitizeHeader("   "));
    }
}
