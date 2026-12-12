package com.hired.controller;

import com.hired.model.FollowUpDraft;
import com.hired.model.StatusSuggestion;
import com.hired.service.AiService;
import com.hired.service.AiUnavailableException;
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
import java.math.BigDecimal;
import java.util.Map;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * POST /api/ai/parse-posting (job posting text or screenshot -> draft application) and
 * POST /api/ai/suggest-status (email about an application -> suggested status change) and
 * POST /api/ai/classify (smart paste: works out whether text or a screenshot is a posting or an email) and
 * POST /api/ai/draft-follow-up (a follow-up email for one application).
 * Both only return a suggestion; nothing is saved. AuthenticationFilter guarantees a logged-in user.
 */
@WebServlet("/api/ai/*")
public class AiServlet extends HttpServlet {

    private static final Logger LOGGER = Logger.getLogger(AiServlet.class.getName());

    @Inject
    private AiService service;

    // HttpServlet answers other methods with an HTML 405; the API must always answer in JSON.
    @Override
    protected void service(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if ("POST".equals(request.getMethod())) {
            super.service(request, response);
        } else if ("/parse-posting".equals(request.getPathInfo()) || "/suggest-status".equals(request.getPathInfo())
                || "/classify".equals(request.getPathInfo()) || "/draft-follow-up".equals(request.getPathInfo())) {
            JsonUtil.writeError(response, 405, "Method not allowed");
        } else {
            JsonUtil.writeError(response, 404, "Not found");
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo();
        try {
            if ("/parse-posting".equals(path)) {
                parsePosting(request, response);
            } else if ("/suggest-status".equals(path)) {
                suggestStatus(request, response);
            } else if ("/classify".equals(path)) {
                classify(request, response);
            } else if ("/draft-follow-up".equals(path)) {
                draftFollowUp(request, response);
            } else {
                JsonUtil.writeError(response, 404, "Not found");
            }
        } catch (JsonbException e) {
            JsonUtil.writeError(response, 400, "Request body must be a valid JSON object");
        } catch (ValidationException e) {
            JsonUtil.writeError(response, 400, e.getMessage());
        } catch (AiUnavailableException e) {
            // 503: the server has no API key. 502: Google failed or refused. The message is meant for the user.
            JsonUtil.writeError(response, e.isConfigured() ? 502 : 503, e.getMessage());
        } catch (Exception e) {
            // Logged without the request body: pasted emails and postings stay out of the server log.
            LOGGER.log(Level.SEVERE, "POST /api/ai" + path + " failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    private void parsePosting(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        JsonUtil.write(response, 200, service.parsePosting(getString(body, "text"),
            getString(body, "imageBase64"), getString(body, "mimeType"), getString(body, "today")));
    }

    private void suggestStatus(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        StatusSuggestion suggestion = service.suggestStatus(userId(request), getId(body, "applicationId"),
            getString(body, "text"), getString(body, "today"));
        if (suggestion == null) {
            // Same answer for "does not exist" and "belongs to someone else".
            JsonUtil.writeError(response, 404, "Application not found");
            return;
        }
        JsonUtil.write(response, 200, suggestion);
    }

    private void classify(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        JsonUtil.write(response, 200, service.classify(userId(request), getString(body, "text"),
            getString(body, "imageBase64"), getString(body, "mimeType"), getString(body, "today")));
    }

    private void draftFollowUp(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        FollowUpDraft draft = service.draftFollowUp(userId(request), getId(body, "applicationId"),
            getString(body, "today"));
        if (draft == null) {
            // Same answer for "does not exist" and "belongs to someone else".
            JsonUtil.writeError(response, 404, "Application not found");
            return;
        }
        JsonUtil.write(response, 200, draft);
    }

    // The filter has already checked that the session and userId exist.
    private long userId(HttpServletRequest request) {
        return (Long) request.getSession(false).getAttribute("userId");
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> readBody(HttpServletRequest request) throws IOException {
        Map<String, Object> body = JsonUtil.read(request, Map.class);
        if (body == null) {
            throw new ValidationException("Request body must be a valid JSON object");
        }
        return body;
    }

    // Missing and null both mean "not given". Any other non-string value is rejected.
    private String getString(Map<String, Object> body, String key) {
        Object value = body.get(key);
        if (value == null || value instanceof String) {
            return (String) value;
        }
        throw new ValidationException(key + " must be a text value");
    }

    // JSON-B reads JSON numbers in a Map as BigDecimal.
    private long getId(Map<String, Object> body, String key) {
        if (body.get(key) instanceof BigDecimal number) {
            try {
                long id = number.longValueExact();
                if (id > 0) {
                    return id;
                }
            } catch (ArithmeticException e) {
                // Not a whole number: falls through to the error below.
            }
        }
        throw new ValidationException(key + " must be a positive whole number");
    }
}
