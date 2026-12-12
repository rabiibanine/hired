package com.hired.controller;

import com.hired.service.DiscoverService;
import com.hired.service.ValidationException;
import com.hired.util.JsonUtil;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.LocalDate;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * GET /api/discover: jobs other users track, ranked for the logged-in user; GET /api/discover?q=java searches them.
 * AuthenticationFilter guarantees a user.
 */
@WebServlet("/api/discover")
public class DiscoverServlet extends HttpServlet {

    private static final Logger LOGGER = Logger.getLogger(DiscoverServlet.class.getName());

    @Inject
    private DiscoverService service;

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
        try {
            long userId = (Long) request.getSession(false).getAttribute("userId");
            JsonUtil.write(response, 200, service.feed(userId, LocalDate.now(), request.getParameter("q")));
        } catch (ValidationException e) {
            JsonUtil.writeError(response, 400, e.getMessage());
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "GET /api/discover failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }
}
