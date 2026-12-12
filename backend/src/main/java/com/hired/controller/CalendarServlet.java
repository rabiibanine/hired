package com.hired.controller;

import com.hired.service.CalendarFeedService;
import com.hired.util.JsonUtil;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * GET /api/calendar/{secret}.ics: the calendar feed, fetched by calendar apps without a session.
 * POST /api/calendar/link: a new feed link (login required; replaces the old one).
 * DELETE /api/calendar/link: turns the feed off (login required).
 * AuthenticationFilter lets only the .ics path through without a session.
 */
@WebServlet("/api/calendar/*")
public class CalendarServlet extends HttpServlet {

    private static final Logger LOGGER = Logger.getLogger(CalendarServlet.class.getName());
    private static final String LINK_PATH = "/link";
    private static final String FEED_SUFFIX = ".ics";

    @Inject
    private CalendarFeedService service;

    // HttpServlet answers other methods with an HTML 405; the API must always answer in JSON.
    @Override
    protected void service(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String path = request.getPathInfo();
        String method = request.getMethod();
        boolean feedPath = path != null && path.endsWith(FEED_SUFFIX);
        if ((LINK_PATH.equals(path) && ("POST".equals(method) || "DELETE".equals(method)))
                || (feedPath && "GET".equals(method))) {
            super.service(request, response);
        } else if (LINK_PATH.equals(path) || feedPath) {
            JsonUtil.writeError(response, 405, "Method not allowed");
        } else {
            JsonUtil.writeError(response, 404, "Not found");
        }
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        try {
            String path = request.getPathInfo();
            String token = path.substring(1, path.length() - FEED_SUFFIX.length());
            String ics = service.feed(token, LocalDateTime.now(ZoneOffset.UTC));
            if (ics == null) {
                // Same answer for a malformed, reset or unknown link, so nothing can be learned by trying.
                JsonUtil.writeError(response, 404, "Calendar not found");
                return;
            }
            response.setStatus(200);
            response.setContentType("text/calendar;charset=UTF-8");
            // Always fresh: a cached copy would hide changes, and the content is personal.
            response.setHeader("Cache-Control", "no-store");
            response.getWriter().write(ics);
        } catch (Exception e) {
            // Logged without the URL: it contains the secret.
            LOGGER.log(Level.SEVERE, "GET calendar feed failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        try {
            String token = service.createLink(userId(request));
            if (token == null) {
                notLoggedIn(request, response);
                return;
            }
            // The full address the calendar app will fetch, straight from WildFly (not through the Vite dev server),
            // built from the address this request came to.
            String url = request.getScheme() + "://" + request.getServerName() + ":" + request.getServerPort()
                + request.getContextPath() + "/api/calendar/" + token + FEED_SUFFIX;
            JsonUtil.write(response, 201, Map.of("url", url));
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "POST /api/calendar/link failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    @Override
    protected void doDelete(HttpServletRequest request, HttpServletResponse response) throws IOException {
        try {
            if (!service.removeLink(userId(request))) {
                notLoggedIn(request, response);
                return;
            }
            response.setStatus(204);
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "DELETE /api/calendar/link failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    private long userId(HttpServletRequest request) {
        return (Long) request.getSession(false).getAttribute("userId");
    }

    // The account no longer exists, so the session is worthless.
    private void notLoggedIn(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.getSession(false).invalidate();
        JsonUtil.writeError(response, 401, "Not logged in");
    }
}
