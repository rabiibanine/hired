package com.hired.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.hired.model.JobApplication;
import com.hired.model.JobStatus;
import com.hired.model.StatusSuggestion;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;

class InboxServiceTest {

    private static JobApplication application() {
        JobApplication app = new JobApplication();
        app.setStatus(JobStatus.APPLIED);
        app.setInterviewAt(LocalDateTime.of(2026, 12, 18, 11, 0));
        return app;
    }

    private static StatusSuggestion suggestion(JobStatus status, LocalDateTime interviewAt, LocalDate followUp) {
        StatusSuggestion suggestion = new StatusSuggestion();
        suggestion.setStatus(status);
        suggestion.setInterviewAt(interviewAt);
        suggestion.setFollowUpDate(followUp);
        suggestion.setReason("The recruiter invites you to an interview.");
        return suggestion;
    }

    @Test
    void keepsOnlyWhatWouldChange() {
        // Same interview time as already entered: only the status change is left.
        StatusSuggestion changes = InboxService.onlyChanges(application(),
            suggestion(JobStatus.INTERVIEW, LocalDateTime.of(2026, 12, 18, 11, 0), null));
        assertEquals(JobStatus.INTERVIEW, changes.getStatus());
        assertNull(changes.getInterviewAt());
        assertEquals("The recruiter invites you to an interview.", changes.getReason());
    }

    @Test
    void anEmailThatRepeatsTheApplicationNeedsNoAttention() {
        assertNull(InboxService.onlyChanges(application(),
            suggestion(JobStatus.APPLIED, LocalDateTime.of(2026, 12, 18, 11, 0), null)));
        assertNull(InboxService.onlyChanges(application(), suggestion(null, null, null)));
        assertNull(InboxService.onlyChanges(application(), null));
    }

    @Test
    void newDatesCount() {
        StatusSuggestion changes = InboxService.onlyChanges(application(),
            suggestion(null, LocalDateTime.of(2026, 12, 19, 9, 30), LocalDate.of(2026, 12, 22)));
        assertNull(changes.getStatus());
        assertEquals(LocalDateTime.of(2026, 12, 19, 9, 30), changes.getInterviewAt());
        assertEquals(LocalDate.of(2026, 12, 22), changes.getFollowUpDate());
    }

    @Test
    void pollIntervalHasASafeMinimumAndDefault() {
        assertEquals(3600, MailPoller.pollSeconds(null));
        assertEquals(3600, MailPoller.pollSeconds("soon"));
        assertEquals(60, MailPoller.pollSeconds("1"));
        assertEquals(900, MailPoller.pollSeconds(" 900 "));
    }

    @Test
    void onlyEmailsNamingATrackedCompanyPassTheFilter() {
        List<String> companies = List.of("Globex", "Acme", "X");
        assertTrue(InboxService.mentionsCompany("Fwd: Interview at GLOBEX Corporation", companies));
        assertTrue(InboxService.mentionsCompany("Thanks for applying to Acme.", companies));
        // Part of another word does not count, and one-letter names are too common to filter on.
        assertFalse(InboxService.mentionsCompany("Weekend trip to Acmeville", companies));
        assertFalse(InboxService.mentionsCompany("X marks the spot", companies));
        assertFalse(InboxService.mentionsCompany("Your pizza is on its way", companies));
        assertFalse(InboxService.mentionsCompany("Anything", List.of()));
    }
}
