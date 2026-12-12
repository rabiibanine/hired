package com.hired.filter;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class AuthenticationFilterTest {

    @Test
    void onlyTheFeedItselfSkipsTheSessionCheck() {
        assertTrue(AuthenticationFilter.isCalendarFeed("/api/calendar/abcDEF123_-.ics"));
        assertFalse(AuthenticationFilter.isCalendarFeed("/api/calendar/link"));
        assertFalse(AuthenticationFilter.isCalendarFeed("/api/calendar/x/y.ics"));
        assertFalse(AuthenticationFilter.isCalendarFeed("/api/applications/1/interview.ics"));
    }
}
