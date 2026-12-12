package com.hired.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.hired.model.ApplicationDraft;
import com.hired.model.JobStatus;
import com.hired.model.StatusSuggestion;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;

class AiServiceTest {

    @Test
    void draftKeepsValidFieldsAndTrimsThem() {
        Map<String, Object> answer = new HashMap<>();
        answer.put("company", "  Acme Corp ");
        answer.put("position", "Junior Java Developer");
        answer.put("jobUrl", "https://acme.example/jobs/42");
        answer.put("appliedDate", "2026-12-10");
        answer.put("notes", "Casablanca, hybrid");

        ApplicationDraft draft = AiService.toDraft(answer);

        assertEquals("Acme Corp", draft.getCompany());
        assertEquals("Junior Java Developer", draft.getPosition());
        assertEquals("https://acme.example/jobs/42", draft.getJobUrl());
        assertEquals(LocalDate.of(2026, 12, 10), draft.getAppliedDate());
        assertEquals("Casablanca, hybrid", draft.getNotes());
    }

    @Test
    void draftDropsInvalidValues() {
        Map<String, Object> answer = new HashMap<>();
        answer.put("company", "x".repeat(200));
        answer.put("position", "null");
        answer.put("jobUrl", "javascript:alert(1)");
        answer.put("appliedDate", "last Tuesday");
        answer.put("notes", 42);

        ApplicationDraft draft = AiService.toDraft(answer);

        assertEquals(150, draft.getCompany().length());
        assertNull(draft.getPosition());
        assertNull(draft.getJobUrl());
        assertNull(draft.getAppliedDate());
        assertNull(draft.getNotes());
    }

    @Test
    void suggestionParsesStatusAndDates() {
        Map<String, Object> answer = new HashMap<>();
        answer.put("status", "interview");
        answer.put("interviewAt", "2026-12-18T10:00:45");
        answer.put("followUpDate", "2026-12-16");
        answer.put("reason", "The email invites you to an interview.");

        StatusSuggestion suggestion = AiService.toSuggestion(answer);

        assertEquals(JobStatus.INTERVIEW, suggestion.getStatus());
        assertEquals(LocalDateTime.of(2026, 12, 18, 10, 0), suggestion.getInterviewAt());
        assertEquals(LocalDate.of(2026, 12, 16), suggestion.getFollowUpDate());
        assertEquals("The email invites you to an interview.", suggestion.getReason());
    }

    @Test
    void suggestionIgnoresUnknownStatusAndBadDates() {
        Map<String, Object> answer = new HashMap<>();
        answer.put("status", "HIRED");
        answer.put("interviewAt", "tomorrow morning");
        answer.put("followUpDate", null);

        StatusSuggestion suggestion = AiService.toSuggestion(answer);

        assertNull(suggestion.getStatus());
        assertNull(suggestion.getInterviewAt());
        assertNull(suggestion.getFollowUpDate());
    }

    @Test
    void postingNeedsExactlyOneInput() {
        AiService service = new AiService();
        assertThrows(ValidationException.class, () -> service.parsePosting(null, null, null, null));
        assertThrows(ValidationException.class, () -> service.parsePosting("text", "aGVsbG8=", "image/png", null));
    }

    @Test
    void screenshotMustBeASupportedValidImage() {
        AiService service = new AiService();
        assertThrows(ValidationException.class, () -> service.parsePosting(null, "aGVsbG8=", "image/gif", null));
        assertThrows(ValidationException.class, () -> service.parsePosting(null, "not base64!", "image/png", null));
    }

    @Test
    void todayFallsBackToServerDate() {
        assertEquals(LocalDate.of(2026, 12, 12), AiService.parseToday("2026-12-12"));
        assertEquals(LocalDate.now(), AiService.parseToday("garbage"));
    }
}
