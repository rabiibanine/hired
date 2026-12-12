package com.hired.filter;

import com.hired.util.JsonUtil;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.util.Set;

/**
 * Every /api request needs a logged-in session, except login, register and the calendar feed. The feed is
 * fetched by calendar apps, which have no session: the secret in its URL identifies the user instead
 * (CalendarFeedService), and it can only read that user's calendar.
 */
@WebFilter("/api/*")
public class AuthenticationFilter extends HttpFilter {

    private static final Set<String> PUBLIC_PATHS = Set.of("/api/auth/login", "/api/auth/register");
    private static final String CALENDAR_PREFIX = "/api/calendar/";

    @Override
    protected void doFilter(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        // Servlet path + path info are already decoded and normalized, unlike the raw request URI,
        // so tricks like "/api/auth/login/../me" cannot slip through.
        String pathInfo = request.getPathInfo();
        String path = request.getServletPath() + (pathInfo == null ? "" : pathInfo);
        if (PUBLIC_PATHS.contains(path) || isCalendarFeed(path)) {
            chain.doFilter(request, response);
            return;
        }

        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("userId") == null) {
            JsonUtil.writeError(response, 401, "Not logged in");
            return;
        }
        chain.doFilter(request, response);
    }

    // Exactly /api/calendar/<one segment>.ics: not /api/calendar/link, and no deeper paths.
    static boolean isCalendarFeed(String path) {
        return path.startsWith(CALENDAR_PREFIX) && path.endsWith(".ics")
            && path.indexOf('/', CALENDAR_PREFIX.length()) == -1;
    }
}
