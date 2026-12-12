package com.hired.controller;

import com.hired.model.ApplicationEvent;
import com.hired.service.ApplicationEventService;
import com.hired.util.JsonUtil;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * GET /api/events: the status history of all the user's applications, oldest first.
 * GET /api/events?applicationId=3: the history of one application.
 * Read-only: events are written by the backend whenever an application is created or its status changes.
 */
@WebServlet("/api/events")
public class ApplicationEventServlet extends HttpServlet {

    private static final Logger LOGGER = Logger.getLogger(ApplicationEventServlet.class.getName());

    @Inject
    private ApplicationEventService service;

    // HttpServlet answers other methods with an HTML 405; the API must always answer in JSON.
    @Override
    protected void service(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        if ("GET".equals(request.getMethod())) {
            super.service(request, response);
        } else {
            JsonUtil.writeError(response, 405, "Method not allowed");
        }
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        long userId = (Long) request.getSession(false).getAttribute("userId");
        String applicationId = request.getParameter("applicationId");
        try {
            if (applicationId == null || applicationId.isBlank()) {
                JsonUtil.write(response, 200, service.listForUser(userId));
                return;
            }
            if (!applicationId.matches("[0-9]{1,18}")) {
                JsonUtil.writeError(response, 400, "applicationId must be a positive whole number");
                return;
            }
            List<ApplicationEvent> events = service.listForApplication(userId, Long.parseLong(applicationId));
            if (events == null) {
                JsonUtil.writeError(response, 404, "Application not found");
                return;
            }
            JsonUtil.write(response, 200, events);
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "GET /api/events failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }
}
