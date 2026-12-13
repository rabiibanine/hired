package com.hired.controller;

import com.hired.model.MailAccount;
import com.hired.service.MailUnavailableException;
import com.hired.service.MailboxService;
import com.hired.service.ValidationException;
import com.hired.util.JsonUtil;
import jakarta.inject.Inject;
import jakarta.json.bind.JsonbException;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * The user's connected mailbox for email sync. GET /api/mailbox, PUT /api/mailbox (connect: test the login, then
 * store it), DELETE /api/mailbox (disconnect). The mailbox password is never returned or logged.
 * AuthenticationFilter guarantees a logged-in user.
 */
@WebServlet("/api/mailbox")
public class MailboxServlet extends HttpServlet {

    private static final Logger LOGGER = Logger.getLogger(MailboxServlet.class.getName());

    @Inject
    private MailboxService service;

    // HttpServlet answers other methods with an HTML 405; the API must always answer in JSON.
    @Override
    protected void service(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String method = request.getMethod();
        if ("GET".equals(method) || "PUT".equals(method) || "DELETE".equals(method)) {
            super.service(request, response);
        } else {
            JsonUtil.writeError(response, 405, "Method not allowed");
        }
    }

    /** {"mailbox": MailAccount or null, "available", "testServer"}: "not connected" is a normal answer, not an error. */
    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        try {
            Map<String, Object> body = new HashMap<>();
            body.put("mailbox", service.find(userId(request)));
            body.put("available", MailboxService.isConfigured());
            // The local test mail server (host:port), so the form can offer it in the demo; null when there is none.
            body.put("testServer", System.getenv("MAIL_TEST_SERVER"));
            JsonUtil.write(response, 200, body);
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "GET /api/mailbox failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response) throws IOException {
        if (!MailboxService.isConfigured()) {
            JsonUtil.writeError(response, 503, "Email sync is not set up on this server.");
            return;
        }
        try {
            Map<String, Object> body = readBody(request);
            Object port = body.get("port");
            MailAccount account = service.connect(userId(request), getString(body, "host"),
                port instanceof Number number ? Integer.valueOf(number.intValue()) : null,
                getString(body, "email"), getString(body, "password"));
            JsonUtil.write(response, 200, account);
        } catch (ValidationException e) {
            JsonUtil.writeError(response, 400, e.getMessage());
        } catch (MailUnavailableException e) {
            // Wrong server, port or password: the user can fix it in the form, so 400 with the reason.
            JsonUtil.writeError(response, 400, e.getMessage());
        } catch (JsonbException e) {
            JsonUtil.writeError(response, 400, "Request body must be a valid JSON object");
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "PUT /api/mailbox failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    @Override
    protected void doDelete(HttpServletRequest request, HttpServletResponse response) throws IOException {
        try {
            if (service.disconnect(userId(request))) {
                response.setStatus(204);
            } else {
                JsonUtil.writeError(response, 404, "No mailbox is connected");
            }
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "DELETE /api/mailbox failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> readBody(HttpServletRequest request) throws IOException {
        Map<String, Object> body = JsonUtil.read(request, Map.class);
        if (body == null) {
            throw new ValidationException("Request body must be a valid JSON object");
        }
        return body;
    }

    private String getString(Map<String, Object> body, String key) {
        Object value = body.get(key);
        return value instanceof String text ? text : null;
    }

    private long userId(HttpServletRequest request) {
        return (Long) request.getSession(false).getAttribute("userId");
    }
}
