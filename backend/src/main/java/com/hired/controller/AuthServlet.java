package com.hired.controller;

import com.hired.model.User;
import com.hired.service.AuthService;
import com.hired.service.EmailAlreadyRegisteredException;
import com.hired.service.ValidationException;
import com.hired.util.JsonUtil;
import jakarta.inject.Inject;
import jakarta.json.bind.JsonbException;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * POST /api/auth/register, POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me,
 * PUT /api/auth/password (change password), PUT /api/auth/sharing (Discover opt-in),
 * PUT /api/auth/interests (kinds of jobs the user looks for),
 * DELETE /api/auth/me (delete the account).
 * AuthenticationFilter lets login and register through; every other path here has a logged-in session.
 */
@WebServlet("/api/auth/*")
public class AuthServlet extends HttpServlet {

    private static final Logger LOGGER = Logger.getLogger(AuthServlet.class.getName());

    @Inject
    private AuthService authService;

    // HttpServlet answers other methods with an HTML 405; the API must always answer in JSON.
    @Override
    protected void service(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String method = request.getMethod();
        if ("GET".equals(method) || "POST".equals(method) || "PUT".equals(method) || "DELETE".equals(method)) {
            super.service(request, response);
        } else {
            JsonUtil.writeError(response, 405, "Method not allowed");
        }
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo();
        try {
            if ("/me".equals(path)) {
                me(request, response);
            } else if (isKnownPath(path)) {
                JsonUtil.writeError(response, 405, "Method not allowed");
            } else {
                JsonUtil.writeError(response, 404, "Not found");
            }
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "GET /api/auth" + path + " failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo();
        try {
            if ("/register".equals(path)) {
                register(request, response);
            } else if ("/login".equals(path)) {
                login(request, response);
            } else if ("/logout".equals(path)) {
                logout(request, response);
            } else if (isKnownPath(path)) {
                JsonUtil.writeError(response, 405, "Method not allowed");
            } else {
                JsonUtil.writeError(response, 404, "Not found");
            }
        } catch (JsonbException e) {
            JsonUtil.writeError(response, 400, "Request body must be a valid JSON object");
        } catch (ValidationException e) {
            JsonUtil.writeError(response, 400, e.getMessage());
        } catch (EmailAlreadyRegisteredException e) {
            JsonUtil.writeError(response, 409, e.getMessage());
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "POST /api/auth" + path + " failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo();
        boolean otherPut = "/sharing".equals(path) || "/interests".equals(path) || "/preferences".equals(path);
        handleAccountChange(request, response, "PUT", otherPut ? path : "/password");
    }

    @Override
    protected void doDelete(HttpServletRequest request, HttpServletResponse response) throws IOException {
        handleAccountChange(request, response, "DELETE", "/me");
    }

    // PUT /password, /sharing, /interests and /preferences and DELETE /me, with the same error handling as POST.
    private void handleAccountChange(HttpServletRequest request, HttpServletResponse response, String method,
                                     String acceptedPath) throws IOException {
        String path = request.getPathInfo();
        try {
            if (!acceptedPath.equals(path)) {
                JsonUtil.writeError(response, isKnownPath(path) ? 405 : 404,
                    isKnownPath(path) ? "Method not allowed" : "Not found");
            } else if ("/sharing".equals(path)) {
                updateSharing(request, response);
            } else if ("/interests".equals(path)) {
                updateJobInterests(request, response);
            } else if ("/preferences".equals(path)) {
                updatePreferences(request, response);
            } else if ("PUT".equals(method)) {
                changePassword(request, response);
            } else {
                deleteAccount(request, response);
            }
        } catch (JsonbException e) {
            JsonUtil.writeError(response, 400, "Request body must be a valid JSON object");
        } catch (ValidationException e) {
            JsonUtil.writeError(response, 400, e.getMessage());
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, method + " /api/auth" + path + " failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    private void changePassword(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        HttpSession session = request.getSession(false);
        if (!authService.changePassword((Long) session.getAttribute("userId"),
                getString(body, "currentPassword"), getString(body, "newPassword"))) {
            session.invalidate();
            JsonUtil.writeError(response, 401, "Not logged in");
            return;
        }
        // A new session id: a copy of the old session cookie stops working after the password change.
        request.changeSessionId();
        response.setStatus(204);
    }

    private void updateSharing(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        Object value = body.get("shareApplications");
        HttpSession session = request.getSession(false);
        User user = authService.updateSharing((Long) session.getAttribute("userId"),
            value instanceof Boolean ? (Boolean) value : null);
        if (user == null) {
            session.invalidate();
            JsonUtil.writeError(response, 401, "Not logged in");
            return;
        }
        JsonUtil.write(response, 200, user);
    }

    private void updatePreferences(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        HttpSession session = request.getSession(false);
        User user = authService.updatePreferences((Long) session.getAttribute("userId"),
            getString(body, "applicationsView"), getString(body, "upcomingView"));
        if (user == null) {
            session.invalidate();
            JsonUtil.writeError(response, 401, "Not logged in");
            return;
        }
        JsonUtil.write(response, 200, user);
    }

    private void updateJobInterests(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        Object value = body.get("jobInterests");
        HttpSession session = request.getSession(false);
        User user = authService.updateJobInterests((Long) session.getAttribute("userId"),
            value instanceof List ? (List<?>) value : null);
        if (user == null) {
            session.invalidate();
            JsonUtil.writeError(response, 401, "Not logged in");
            return;
        }
        JsonUtil.write(response, 200, user);
    }

    private void deleteAccount(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        HttpSession session = request.getSession(false);
        boolean deleted = authService.deleteAccount((Long) session.getAttribute("userId"), getString(body, "password"));
        // Deleted now or already gone: either way this session belongs to no account any more.
        session.invalidate();
        if (!deleted) {
            JsonUtil.writeError(response, 401, "Not logged in");
            return;
        }
        response.setStatus(204);
    }

    private boolean isKnownPath(String path) {
        return "/register".equals(path) || "/login".equals(path) || "/logout".equals(path)
            || "/me".equals(path) || "/password".equals(path) || "/sharing".equals(path)
            || "/interests".equals(path) || "/preferences".equals(path);
    }

    private void register(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        User user = authService.register(
            getString(body, "email"), getString(body, "password"), getString(body, "fullName"));
        startSession(request, user);
        JsonUtil.write(response, 201, user);
    }

    private void login(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        User user = authService.login(getString(body, "email"), getString(body, "password"));
        if (user == null) {
            // Same message whether the email exists or not, so accounts cannot be discovered.
            JsonUtil.writeError(response, 401, "Invalid email or password");
            return;
        }
        startSession(request, user);
        JsonUtil.write(response, 200, user);
    }

    private void logout(HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        response.setStatus(204);
    }

    private void me(HttpServletRequest request, HttpServletResponse response) throws Exception {
        HttpSession session = request.getSession(false);
        User user = authService.findById((Long) session.getAttribute("userId"));
        if (user == null) {
            // The account no longer exists, so the session is worthless.
            session.invalidate();
            JsonUtil.writeError(response, 401, "Not logged in");
            return;
        }
        JsonUtil.write(response, 200, user);
    }

    private void startSession(HttpServletRequest request, User user) {
        HttpSession session = request.getSession();
        // A new id after login prevents session fixation (reusing an id an attacker planted before login).
        request.changeSessionId();
        session.setAttribute("userId", user.getId());
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> readBody(HttpServletRequest request) throws IOException {
        Map<String, Object> body = JsonUtil.read(request, Map.class);
        if (body == null) {
            throw new ValidationException("Request body must be a valid JSON object");
        }
        return body;
    }

    // A field that is missing or not a string counts as missing; the service then reports it as required.
    private String getString(Map<String, Object> body, String key) {
        Object value = body.get(key);
        return value instanceof String ? (String) value : null;
    }
}
