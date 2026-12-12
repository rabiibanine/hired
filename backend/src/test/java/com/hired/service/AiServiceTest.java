package com.hired.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.hired.model.ApplicationDraft;
import com.hired.model.FollowUpDraft;
import com.hired.model.JobApplication;
import com.hired.model.JobStatus;
import com.hired.model.SmartPasteResult;
import com.hired.model.StatusSuggestion;
import java.time.LocalDate;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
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

    private static List<JobApplication> apps() {
        JobApplication app = new JobApplication();
        app.setId(7L);
        app.setCompany("Acme");
        return List.of(app);
    }

    @Test
    void classifyKeepsValidPostingsOnly() {
        Map<String, Object> first = new HashMap<>();
        first.put("company", "Acme");
        first.put("position", "Developer");
        Map<String, Object> empty = new HashMap<>();
        Map<String, Object> answer = new HashMap<>();
        answer.put("kind", "POSTING");
        answer.put("postings", List.of(first, empty));

        SmartPasteResult result = AiService.toResult(answer, apps());

        assertEquals("POSTING", result.getKind());
        assertEquals(1, result.getDrafts().size());
        assertEquals("Acme", result.getDrafts().get(0).getCompany());
    }

    @Test
    void classifyWithoutUsablePostingsIsOther() {
        Map<String, Object> answer = new HashMap<>();
        answer.put("kind", "POSTING");
        answer.put("postings", List.of(new HashMap<>()));
        assertEquals("OTHER", AiService.toResult(answer, apps()).getKind());
    }

    @Test
    void classifyEmailOnlyMatchesTheUsersOwnApplications() {
        Map<String, Object> suggestion = new HashMap<>();
        suggestion.put("status", "OFFER");
        suggestion.put("reason", "You got an offer.");
        Map<String, Object> answer = new HashMap<>();
        answer.put("kind", "EMAIL");
        answer.put("applicationId", new BigDecimal(7));
        answer.put("suggestion", suggestion);

        SmartPasteResult mine = AiService.toResult(answer, apps());
        assertEquals(7L, mine.getApplicationId());
        assertEquals(JobStatus.OFFER, mine.getSuggestion().getStatus());

        // An id the model made up, or one belonging to another user, is never passed on.
        answer.put("applicationId", new BigDecimal(99));
        SmartPasteResult other = AiService.toResult(answer, apps());
        assertEquals("EMAIL", other.getKind());
        assertNull(other.getApplicationId());
    }

    @Test
    void classifyUnknownKindIsOther() {
        Map<String, Object> answer = new HashMap<>();
        answer.put("kind", "RECIPE");
        assertEquals("OTHER", AiService.toResult(answer, apps()).getKind());
    }

    @Test
    void classifyNeedsExactlyOneInput() {
        AiService service = new AiService();
        assertThrows(ValidationException.class, () -> service.classify(1, null, null, null, null));
        assertThrows(ValidationException.class, () -> service.classify(1, "text", "aGVsbG8=", "image/png", null));
    }

    @Test
    void followUpIsTrimmedAndLimited() {
        Map<String, Object> answer = new HashMap<>();
        answer.put("subject", "  Following up on my application ");
        answer.put("body", "x".repeat(4000));

        FollowUpDraft draft = AiService.toFollowUp(answer);

        assertEquals("Following up on my application", draft.getSubject());
        assertEquals(3000, draft.getBody().length());
    }

    @Test
    void followUpWithoutTextHasNullFields() {
        FollowUpDraft draft = AiService.toFollowUp(Map.of("subject", " "));
        assertNull(draft.getSubject());
        assertNull(draft.getBody());
    }
}
