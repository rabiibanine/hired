package com.hired.service;

import com.hired.dao.ApplicationEventDAO;
import com.hired.model.ApplicationEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import java.sql.SQLException;
import java.util.List;

/** Reading the status history. Events are written by JobApplicationDAO together with the application. */
@ApplicationScoped
public class ApplicationEventService {

    @Inject
    private ApplicationEventDAO applicationEventDAO;

    @Inject
    private JobApplicationService jobApplicationService;

    public List<ApplicationEvent> listForUser(long userId) throws SQLException {
        return applicationEventDAO.findByUser(userId);
    }

    /** Returns null when the application does not exist or belongs to another user. */
    public List<ApplicationEvent> listForApplication(long userId, long applicationId) throws SQLException {
        // Checked first, so "not yours" is a 404 instead of an empty history.
        if (jobApplicationService.findById(userId, applicationId) == null) {
            return null;
        }
        return applicationEventDAO.findByApplication(userId, applicationId);
    }
}
