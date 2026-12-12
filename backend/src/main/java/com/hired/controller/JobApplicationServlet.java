package com.hired.controller;

import com.hired.model.JobApplication;
import com.hired.service.JobApplicationService;
import com.hired.service.ValidationException;
import com.hired.util.CalendarUtil;
import com.hired.util.CsvUtil;
import com.hired.util.JsonUtil;
import jakarta.inject.Inject;
import jakarta.json.bind.JsonbException;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * GET and POST /api/applications, GET, PUT and DELETE /api/applications/{id},
 * GET /api/applications/{id}/interview.ics (calendar file for the interview),
 * POST and DELETE /api/applications/{id}/archive (archive and restore),
 * GET /api/applications/export.csv (all the user's applications as a spreadsheet file).
 * AuthenticationFilter guarantees a session with a userId, and the user id always comes from that session.
 */
@WebServlet("/api/applications/*")
public class JobApplicationServlet extends HttpServlet {

    private static final Logger LOGGER = Logger.getLogger(JobApplicationServlet.class.getName());

    // Marks a path that is neither the collection nor a numeric id, so the request is a 404.
    private static final long INVALID_PATH = -1;

    // Marks the collection path (/api/applications or /api/applications/).
    private static final long COLLECTION = 0;

    // Added after an id to download that application's interview as a calendar file.
    private static final String CALENDAR_SUFFIX = "/interview.ics";

    // The export is a fixed path next to the collection, not an id.
    private static final String EXPORT_PATH = "/export.csv";

    // Added after an id to archive (POST) or restore (DELETE) that application.
    private static final String ARCHIVE_SUFFIX = "/archive";

    @Inject
    private JobApplicationService service;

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
        handle(request, response, "GET");
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        handle(request, response, "POST");
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response) throws IOException {
        handle(request, response, "PUT");
    }

    @Override
    protected void doDelete(HttpServletRequest request, HttpServletResponse response) throws IOException {
        handle(request, response, "DELETE");
    }

    // One place for routing and error handling, so every method answers errors the same way.
    private void handle(HttpServletRequest request, HttpServletResponse response, String method)
            throws IOException {
        String path = request.getPathInfo();
        if (EXPORT_PATH.equals(path)) {
            exportCsv(request, response, method);
            return;
        }
        String suffix = null;
        if (path != null && path.endsWith(CALENDAR_SUFFIX)) {
            suffix = CALENDAR_SUFFIX;
        } else if (path != null && path.endsWith(ARCHIVE_SUFFIX)) {
            suffix = ARCHIVE_SUFFIX;
        }
        long id = parsePath(suffix == null ? path : path.substring(0, path.length() - suffix.length()));
        try {
            if (id == INVALID_PATH || (suffix != null && id == COLLECTION)) {
                JsonUtil.writeError(response, 404, "Not found");
            } else if (CALENDAR_SUFFIX.equals(suffix) && "GET".equals(method)) {
                interviewCalendar(request, response, id);
            } else if (ARCHIVE_SUFFIX.equals(suffix) && "POST".equals(method)) {
                setArchived(request, response, id, true);
            } else if (ARCHIVE_SUFFIX.equals(suffix) && "DELETE".equals(method)) {
                setArchived(request, response, id, false);
            } else if (suffix != null) {
                JsonUtil.writeError(response, 405, "Method not allowed");
            } else if (id == COLLECTION && "GET".equals(method)) {
                list(request, response);
            } else if (id == COLLECTION && "POST".equals(method)) {
                create(request, response);
            } else if (id != COLLECTION && "GET".equals(method)) {
                get(request, response, id);
            } else if (id != COLLECTION && "PUT".equals(method)) {
                update(request, response, id);
            } else if (id != COLLECTION && "DELETE".equals(method)) {
                delete(request, response, id);
            } else {
                JsonUtil.writeError(response, 405, "Method not allowed");
            }
        } catch (JsonbException e) {
            JsonUtil.writeError(response, 400, "Request body must be a valid JSON object");
        } catch (ValidationException e) {
            JsonUtil.writeError(response, 400, e.getMessage());
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, method + " /api/applications" + request.getPathInfo() + " failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    private void list(HttpServletRequest request, HttpServletResponse response) throws Exception {
        List<JobApplication> apps = service.list(userId(request), request.getParameter("status"));
        JsonUtil.write(response, 200, apps);
    }

    private void get(HttpServletRequest request, HttpServletResponse response, long id) throws Exception {
        JobApplication app = service.findById(userId(request), id);
        if (app == null) {
            writeNotFound(response);
            return;
        }
        JsonUtil.write(response, 200, app);
    }

    private void create(HttpServletRequest request, HttpServletResponse response) throws Exception {
        Map<String, Object> body = readBody(request);
        JobApplication app = service.create(userId(request),
            getString(body, "company"), getString(body, "position"), getString(body, "jobUrl"),
            getString(body, "status"), getString(body, "appliedDate"), getString(body, "interviewAt"),
            getString(body, "followUpDate"), getString(body, "notes"));
        JsonUtil.write(response, 201, app);
    }

    private void update(HttpServletRequest request, HttpServletResponse response, long id) throws Exception {
        Map<String, Object> body = readBody(request);
        JobApplication app = service.update(userId(request), id,
            getString(body, "company"), getString(body, "position"), getString(body, "jobUrl"),
            getString(body, "status"), getString(body, "appliedDate"), getString(body, "interviewAt"),
            getString(body, "followUpDate"), getString(body, "notes"));
        if (app == null) {
            writeNotFound(response);
            return;
        }
        JsonUtil.write(response, 200, app);
    }

    private void delete(HttpServletRequest request, HttpServletResponse response, long id) throws Exception {
        if (!service.delete(userId(request), id)) {
            writeNotFound(response);
            return;
        }
        response.setStatus(204);
    }

    private void exportCsv(HttpServletRequest request, HttpServletResponse response, String method)
            throws IOException {
        if (!"GET".equals(method)) {
            JsonUtil.writeError(response, 405, "Method not allowed");
            return;
        }
        try {
            // Every application, archived ones included: the export is the user's full copy of their data.
            String csv = CsvUtil.applications(service.list(userId(request), null));
            response.setStatus(200);
            response.setContentType("text/csv;charset=UTF-8");
            response.setHeader("Content-Disposition", "attachment; filename=\"hired-applications.csv\"");
            response.getWriter().write(csv);
        } catch (Exception e) {
            LOGGER.log(Level.SEVERE, "GET /api/applications/export.csv failed", e);
            JsonUtil.writeError(response, 500, "Something went wrong. Please try again.");
        }
    }

    // Archiving has its own path instead of a field in PUT: PUT replaces every field, so the edit form
    // would otherwise have to send the archived state each time or restore the application by accident.
    private void setArchived(HttpServletRequest request, HttpServletResponse response, long id, boolean archived)
            throws Exception {
        JobApplication app = service.setArchived(userId(request), id, archived);
        if (app == null) {
            writeNotFound(response);
            return;
        }
        JsonUtil.write(response, 200, app);
    }

    private void interviewCalendar(HttpServletRequest request, HttpServletResponse response, long id)
            throws Exception {
        JobApplication app = service.findById(userId(request), id);
        if (app == null) {
            writeNotFound(response);
            return;
        }
        if (app.getInterviewAt() == null) {
            JsonUtil.writeError(response, 404, "This application has no interview date");
            return;
        }
        String ics = CalendarUtil.interviewEvent(app, LocalDateTime.now(ZoneOffset.UTC));
        response.setStatus(200);
        response.setContentType("text/calendar;charset=UTF-8");
        // "attachment" makes the browser download the file; the calendar app then opens it.
        response.setHeader("Content-Disposition", "attachment; filename=\"interview-" + id + ".ics\"");
        response.getWriter().write(ics);
    }

    // Returns COLLECTION, a positive id, or INVALID_PATH.
    private long parsePath(String pathInfo) {
        if (pathInfo == null || "/".equals(pathInfo)) {
            return COLLECTION;
        }
        if (!pathInfo.matches("/[0-9]{1,18}")) {
            return INVALID_PATH;
        }
        long id = Long.parseLong(pathInfo.substring(1));
        // Ids start at 1, so /0 cannot exist.
        return id == 0 ? INVALID_PATH : id;
    }

    // The filter has already checked that the session and userId exist.
    private long userId(HttpServletRequest request) {
        return (Long) request.getSession(false).getAttribute("userId");
    }

    private void writeNotFound(HttpServletResponse response) throws IOException {
        // Same answer for "does not exist" and "belongs to someone else", so ids of other users stay hidden.
        JsonUtil.writeError(response, 404, "Application not found");
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> readBody(HttpServletRequest request) throws IOException {
        Map<String, Object> body = JsonUtil.read(request, Map.class);
        if (body == null) {
            throw new ValidationException("Request body must be a valid JSON object");
        }
        return body;
    }

    // Missing and null both mean "not given". Any other non-string value (a number, a list) is rejected.
    private String getString(Map<String, Object> body, String key) {
        Object value = body.get(key);
        if (value == null || value instanceof String) {
            return (String) value;
        }
        throw new ValidationException(key + " must be a text value");
    }
}
