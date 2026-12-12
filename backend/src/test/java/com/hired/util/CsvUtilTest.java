package com.hired.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.hired.model.JobApplication;
import com.hired.model.JobStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;

class CsvUtilTest {

    @Test
    void plainValuesAreUnchanged() {
        assertEquals("Acme", CsvUtil.field("Acme"));
        assertEquals("", CsvUtil.field(null));
    }

    @Test
    void specialCharactersAreQuoted() {
        assertEquals("\"Acme, Inc.\"", CsvUtil.field("Acme, Inc."));
        assertEquals("\"The \"\"best\"\" job\"", CsvUtil.field("The \"best\" job"));
        assertEquals("\"line one\nline two\"", CsvUtil.field("line one\nline two"));
    }

    @Test
    void formulasAreDefused() {
        assertEquals("'=SUM(A1)", CsvUtil.field("=SUM(A1)"));
        // Defused and quoted, because it also contains quotes.
        assertEquals("\"'=HYPERLINK(\"\"x\"\")\"", CsvUtil.field("=HYPERLINK(\"x\")"));
        assertEquals("'+1", CsvUtil.field("+1"));
        assertEquals("'@cmd", CsvUtil.field("@cmd"));
    }

    @Test
    void buildsHeaderAndRows() {
        JobApplication app = new JobApplication();
        app.setCompany("Acme");
        app.setPosition("Developer");
        app.setStatus(JobStatus.INTERVIEW);
        app.setAppliedDate(LocalDate.of(2026, 12, 1));
        app.setInterviewAt(LocalDateTime.of(2026, 12, 15, 14, 30));
        app.setCreatedAt(LocalDateTime.of(2026, 12, 2, 8, 0));

        String csv = CsvUtil.applications(List.of(app));

        assertTrue(csv.startsWith("﻿Company,Position,Status,"));
        assertTrue(csv.contains("\r\nAcme,Developer,INTERVIEW,2026-12-01,2026-12-15 14:30,,,,,2026-12-02\r\n"));
    }
}
