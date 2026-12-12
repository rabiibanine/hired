package com.hired.util;

import com.hired.model.JobApplication;
import java.util.List;

/**
 * Builds the CSV export of a user's applications (RFC 4180: comma separated, CRLF line endings,
 * fields with commas, quotes or line breaks in double quotes).
 */
public final class CsvUtil {

    private static final String[] HEADER = {
        "Company", "Position", "Status", "Applied date", "Next interview", "Follow up on",
        "Job link", "Notes", "Archived on", "Added on"
    };

    private CsvUtil() {
    }

    public static String applications(List<JobApplication> apps) {
        StringBuilder csv = new StringBuilder();
        // A byte order mark tells Excel the file is UTF-8, so accents and other non-ASCII letters show correctly.
        csv.append('﻿');
        appendRow(csv, HEADER);
        for (JobApplication app : apps) {
            appendRow(csv, new String[] {
                app.getCompany(),
                app.getPosition(),
                app.getStatus().name(),
                text(app.getAppliedDate()),
                app.getInterviewAt() == null ? "" : app.getInterviewAt().toString().replace('T', ' '),
                text(app.getFollowUpDate()),
                app.getJobUrl(),
                app.getNotes(),
                app.getArchivedAt() == null ? "" : app.getArchivedAt().toLocalDate().toString(),
                app.getCreatedAt() == null ? "" : app.getCreatedAt().toLocalDate().toString()
            });
        }
        return csv.toString();
    }

    private static void appendRow(StringBuilder csv, String[] fields) {
        for (int i = 0; i < fields.length; i++) {
            if (i > 0) {
                csv.append(',');
            }
            csv.append(field(fields[i]));
        }
        csv.append("\r\n");
    }

    static String field(String value) {
        if (value == null || value.isEmpty()) {
            return "";
        }
        // A cell starting with = + - @ would run as a formula in Excel ("CSV injection"); a leading ' keeps it text.
        String safe = "=+-@".indexOf(value.charAt(0)) >= 0 ? "'" + value : value;
        if (safe.contains(",") || safe.contains("\"") || safe.contains("\n") || safe.contains("\r")) {
            return "\"" + safe.replace("\"", "\"\"") + "\"";
        }
        return safe;
    }

    private static String text(Object value) {
        return value == null ? "" : value.toString();
    }
}
