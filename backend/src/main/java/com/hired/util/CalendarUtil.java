package com.hired.util;

import com.hired.model.JobApplication;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Builds iCalendar (.ics, RFC 5545) files, which every calendar app (Google, Outlook, Apple, Thunderbird) can read:
 * one application's interview as a download, or all interviews and follow-ups as a subscribed feed.
 * Written by hand because the format is small and plain text.
 */
public final class CalendarUtil {

    private static final DateTimeFormatter ICS_DATE_TIME = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");
    private static final DateTimeFormatter ICS_DATE = DateTimeFormatter.ofPattern("yyyyMMdd");
    // How often a subscribed calendar should check for changes. Only a hint: Outlook and Apple Calendar follow
    // it, Google Calendar uses its own schedule (several hours), and Thunderbird has its own setting.
    private static final String REFRESH_INTERVAL = "PT15M";
    private static final int INTERVIEW_HOURS = 1;
    // RFC 5545: lines end with CRLF, and lines longer than 75 bytes are folded.
    private static final String CRLF = "\r\n";
    private static final int MAX_LINE_BYTES = 75;

    private CalendarUtil() {
    }

    /**
     * The calendar file for the interview of this application. The application must have an interview date.
     * nowUtc is the current UTC time; it is a parameter so tests can use a fixed value.
     */
    public static String interviewEvent(JobApplication app, LocalDateTime nowUtc) {
        StringBuilder ics = new StringBuilder();
        begin(ics);
        appendInterview(ics, app, nowUtc);
        line(ics, "END:VCALENDAR");
        return ics.toString();
    }

    /**
     * The subscribed calendar ("Hired"): every interview (one hour) and every follow-up date (all day) of these
     * applications. Archived applications are left out, so archiving one removes its events at the next refresh.
     * Notes are never included: the feed URL works without a login.
     */
    public static String feed(List<JobApplication> applications, LocalDateTime nowUtc) {
        StringBuilder ics = new StringBuilder();
        begin(ics);
        line(ics, "X-WR-CALNAME:Hired");
        line(ics, "X-WR-CALDESC:" + escape("Interviews and follow-ups from Hired"));
        line(ics, "REFRESH-INTERVAL;VALUE=DURATION:" + REFRESH_INTERVAL);
        line(ics, "X-PUBLISHED-TTL:" + REFRESH_INTERVAL);
        for (JobApplication app : applications) {
            if (app.getArchivedAt() != null) {
                continue;
            }
            if (app.getInterviewAt() != null) {
                appendInterview(ics, app, nowUtc);
            }
            if (app.getFollowUpDate() != null) {
                appendFollowUp(ics, app, nowUtc);
            }
        }
        line(ics, "END:VCALENDAR");
        return ics.toString();
    }

    private static void begin(StringBuilder ics) {
        line(ics, "BEGIN:VCALENDAR");
        line(ics, "VERSION:2.0");
        line(ics, "PRODID:-//Hired//Hired//EN");
        line(ics, "CALSCALE:GREGORIAN");
        line(ics, "METHOD:PUBLISH");
    }

    private static void appendInterview(StringBuilder ics, JobApplication app, LocalDateTime nowUtc) {
        LocalDateTime start = app.getInterviewAt();
        line(ics, "BEGIN:VEVENT");
        // Same UID for the same application, so importing again (or the next feed refresh) updates the event
        // instead of duplicating it.
        line(ics, "UID:application-" + app.getId() + "-interview@hired");
        line(ics, "DTSTAMP:" + nowUtc.format(ICS_DATE_TIME) + "Z");
        // No "Z" and no time zone: a "floating" time, shown as the same clock time in the user's calendar.
        line(ics, "DTSTART:" + start.format(ICS_DATE_TIME));
        line(ics, "DTEND:" + start.plusHours(INTERVIEW_HOURS).format(ICS_DATE_TIME));
        line(ics, "SUMMARY:" + escape("Interview: " + app.getPosition() + " at " + app.getCompany()));
        if (app.getJobUrl() != null) {
            line(ics, "DESCRIPTION:" + escape("Job posting: " + app.getJobUrl()));
        }
        line(ics, "END:VEVENT");
    }

    private static void appendFollowUp(StringBuilder ics, JobApplication app, LocalDateTime nowUtc) {
        LocalDate day = app.getFollowUpDate();
        line(ics, "BEGIN:VEVENT");
        line(ics, "UID:application-" + app.getId() + "-follow-up@hired");
        line(ics, "DTSTAMP:" + nowUtc.format(ICS_DATE_TIME) + "Z");
        // An all-day event: DATE values, and the end is the next day (exclusive), as RFC 5545 requires.
        line(ics, "DTSTART;VALUE=DATE:" + day.format(ICS_DATE));
        line(ics, "DTEND;VALUE=DATE:" + day.plusDays(1).format(ICS_DATE));
        line(ics, "SUMMARY:" + escape("Follow up: " + app.getPosition() + " at " + app.getCompany()));
        // Free, not busy: a reminder should not block the user's day for meeting invitations.
        line(ics, "TRANSP:TRANSPARENT");
        if (app.getJobUrl() != null) {
            line(ics, "DESCRIPTION:" + escape("Job posting: " + app.getJobUrl()));
        }
        line(ics, "END:VEVENT");
    }

    // Text values must escape backslash, semicolon, comma and line breaks.
    static String escape(String text) {
        return text.replace("\\", "\\\\")
            .replace(";", "\\;")
            .replace(",", "\\,")
            .replace("\r\n", "\\n")
            .replace("\n", "\\n")
            .replace("\r", "\\n");
    }

    // Appends one content line, folded into chunks of at most 75 bytes. Each continuation line starts
    // with a space. Splits only between characters, never inside a multi-byte UTF-8 character.
    static void line(StringBuilder ics, String content) {
        int lineBytes = 0;
        for (int i = 0; i < content.length(); ) {
            int codePoint = content.codePointAt(i);
            String character = new String(Character.toChars(codePoint));
            int bytes = character.getBytes(StandardCharsets.UTF_8).length;
            if (lineBytes + bytes > MAX_LINE_BYTES) {
                ics.append(CRLF).append(' ');
                lineBytes = 1;
            }
            ics.append(character);
            lineBytes += bytes;
            i += Character.charCount(codePoint);
        }
        ics.append(CRLF);
    }
}
