package com.hired.controller;

import com.hired.model.JobApplication;
import com.hired.service.InboxService;
import com.hired.service.MailUnavailableException;
import com.hired.service.ValidationException;
import com.hired.util.JsonUtil;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;
import java.util.logging.Level;
import java.util.logging.Logger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Email sync. GET /api/inbox (whether a mailbox is connected, pending suggestions, latest handled emails),
 * POST /api/inbox/check (read the user's mailbox now), POST /api/inbox/{id}/apply, POST /api/inbox/{id}/dismiss.
 * AuthenticationFilter guarantees a logged-in user.
 */
@WebServlet("/api/inbox/*")
public class InboxServlet extends HttpServlet {

    private static final Logger LOGGER = Logger.getLogger(InboxServlet.class.getName());
    private static final Pattern ACTION_PATH = Pattern.compile("^/(\\d{1,18})/(apply|dismiss)$");

    @Inject
    private InboxService service;

    // HttpServlet answers other methods with an HTML 405; the API must always answer in JSON.
    @Override
    protected void service(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String path = request.getPathInfo();
        boolean collection = path == null || "/".equals(path);
        boolean postPath = "/check".equals(path) || (path != null && ACTION_PATH.matcher(path).matches());
        String method = request.getMethod();
        if ((collection && "GET".equals(method)) || (postPath && "POST".equals(method))) {
            super.service(request, response);
        } else if (collection || postPath) {
            JsonUtil.writeError(response, 405, "Method not allowed");
        } else {
            JsonUtil.writeError(response, 404, "Not found");
        }
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        try {
            JsonUtil.write(response, 200, service.inbox(userId(request)));
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "GET /api/inbox failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo();
        try {
            long userId = userId(request);
            if ("/check".equals(path)) {
                boolean complete = service.checkUser(userId);
                Map<String, Object> inbox = service.inbox(userId);
                // true: the AI did not answer, so at least one email waits for the next check.
                inbox.put("aiBusy", !complete);
                JsonUtil.write(response, 200, inbox);
                return;
            }
            Matcher matcher = ACTION_PATH.matcher(path);
            matcher.matches();
            long id = Long.parseLong(matcher.group(1));
            if ("apply".equals(matcher.group(2))) {
                JobApplication updated = service.apply(userId, id);
                if (updated == null) {
                    JsonUtil.writeError(response, 404, "Suggestion not found");
                    return;
                }
                JsonUtil.write(response, 200, updated);
            } else if (service.dismiss(userId, id)) {
                response.setStatus(204);
            } else {
                JsonUtil.writeError(response, 404, "Suggestion not found");
            }
        } catch (MailUnavailableException e) {
            // 503: the mailbox cannot be read right now (server down, login no longer accepted). Meant for the user.
            JsonUtil.writeError(response, 503, e.getMessage());
        } catch (ValidationException e) {
            JsonUtil.writeError(response, 400, e.getMessage());
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "POST /api/inbox" + path + " failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    private long userId(HttpServletRequest request) {
        return (Long) request.getSession(false).getAttribute("userId");
    }
}
