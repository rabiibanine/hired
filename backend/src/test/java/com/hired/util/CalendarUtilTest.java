package com.hired.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.hired.model.JobApplication;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class CalendarUtilTest {

    private static final LocalDateTime NOW_UTC = LocalDateTime.of(2026, 12, 11, 9, 30, 0);

    private JobApplication application() {
        JobApplication app = new JobApplication();
        app.setId(12L);
        app.setCompany("Acme");
        app.setPosition("Junior Backend Developer");
        app.setJobUrl("https://acme.example/jobs/123");
        app.setInterviewAt(LocalDateTime.of(2026, 12, 15, 14, 30));
        return app;
    }

    @Test
    void buildsAOneHourEventInFloatingTime() {
        String ics = CalendarUtil.interviewEvent(application(), NOW_UTC);

        assertTrue(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
        assertTrue(ics.endsWith("END:VEVENT\r\nEND:VCALENDAR\r\n"));
        assertTrue(ics.contains("\r\nUID:application-12-interview@hired\r\n"));
        assertTrue(ics.contains("\r\nDTSTAMP:20261211T093000Z\r\n"));
        assertTrue(ics.contains("\r\nDTSTART:20261215T143000\r\n"));
        assertTrue(ics.contains("\r\nDTEND:20261215T153000\r\n"));
        assertTrue(ics.contains("\r\nSUMMARY:Interview: Junior Backend Developer at Acme\r\n"));
        assertTrue(ics.contains("\r\nDESCRIPTION:Job posting: https://acme.example/jobs/123\r\n"));
    }

    @Test
    void leavesOutTheDescriptionWithoutAJobLink() {
        JobApplication app = application();
        app.setJobUrl(null);
        assertFalse(CalendarUtil.interviewEvent(app, NOW_UTC).contains("DESCRIPTION"));
    }

    @Test
    void escapesSpecialCharacters() {
        assertEquals("Smith\\, Jones \\; Co\\nLine 2 \\\\ end", CalendarUtil.escape("Smith, Jones ; Co\nLine 2 \\ end"));
    }

    @Test
    void foldsLongLinesWithoutBreakingCharacters() {
        StringBuilder ics = new StringBuilder();
        String content = "SUMMARY:" + "é".repeat(100);
        CalendarUtil.line(ics, content);

        String[] lines = ics.toString().split("\r\n");
        for (String line : lines) {
            assertTrue(line.getBytes(StandardCharsets.UTF_8).length <= 75, "line too long: " + line);
        }
        // Unfolding (remove each CRLF + space) gives back the original content.
        assertEquals(content + "\r\n", ics.toString().replace("\r\n ", ""));
    }
}
