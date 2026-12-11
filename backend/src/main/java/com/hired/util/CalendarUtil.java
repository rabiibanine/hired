package com.hired.util;

import com.hired.model.JobApplication;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Builds an iCalendar (.ics, RFC 5545) file for an application's interview, which every calendar app
 * (Google, Outlook, Apple) can import. Written by hand because the format is small and plain text.
 */
public final class CalendarUtil {

    private static final DateTimeFormatter ICS_DATE_TIME = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");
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
        LocalDateTime start = app.getInterviewAt();
        StringBuilder ics = new StringBuilder();
        line(ics, "BEGIN:VCALENDAR");
        line(ics, "VERSION:2.0");
        line(ics, "PRODID:-//Hired//Hired//EN");
        line(ics, "CALSCALE:GREGORIAN");
        line(ics, "METHOD:PUBLISH");
        line(ics, "BEGIN:VEVENT");
        // Same UID for the same application, so importing again updates the event instead of duplicating it.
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
        line(ics, "END:VCALENDAR");
        return ics.toString();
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
