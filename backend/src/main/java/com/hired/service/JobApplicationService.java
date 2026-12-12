package com.hired.service;

import com.hired.dao.JobApplicationDAO;
import com.hired.model.JobApplication;
import com.hired.model.JobStatus;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;

/**
 * Validation and rules for job applications. Every method takes the logged-in user's id,
 * which the servlet reads from the session; it is never taken from the request.
 * Methods that look up one application return null (or false) when it is not found for this user.
 */
@ApplicationScoped
public class JobApplicationService {

    @Inject
    private JobApplicationDAO jobApplicationDAO;

    /** Lists the user's applications. A null or empty status means all statuses. */
    public List<JobApplication> list(long userId, String status) throws SQLException {
        if (status == null || status.isBlank()) {
            return jobApplicationDAO.findByUser(userId);
        }
        return jobApplicationDAO.findByUserAndStatus(userId, parseStatus(status));
    }

    public JobApplication findById(long userId, long id) throws SQLException {
        return jobApplicationDAO.findById(userId, id);
    }

    public JobApplication create(long userId, String company, String position, String jobUrl, String status,
                                 String appliedDate, String interviewAt, String followUpDate, String notes)
            throws SQLException {
        JobApplication app = validate(company, position, jobUrl, status, appliedDate, interviewAt, followUpDate, notes);
        return jobApplicationDAO.create(userId, app);
    }

    public JobApplication update(long userId, long id, String company, String position, String jobUrl,
                                 String status, String appliedDate, String interviewAt, String followUpDate,
                                 String notes) throws SQLException {
        JobApplication app = validate(company, position, jobUrl, status, appliedDate, interviewAt, followUpDate, notes);
        return jobApplicationDAO.update(userId, id, app);
    }

    /** Archives or restores. Returns the application, or null when not found for this user. */
    public JobApplication setArchived(long userId, long id, boolean archived) throws SQLException {
        return jobApplicationDAO.setArchived(userId, id, archived);
    }

    public boolean delete(long userId, long id) throws SQLException {
        return jobApplicationDAO.delete(userId, id);
    }

    // Checks every field and returns a cleaned-up application ready to save, or throws ValidationException.
    private JobApplication validate(String company, String position, String jobUrl, String status,
                                    String appliedDate, String interviewAt, String followUpDate, String notes) {
        JobApplication app = new JobApplication();
        app.setCompany(requireText(company, "Company", 150));
        app.setPosition(requireText(position, "Position", 150));

        String cleanUrl = emptyToNull(jobUrl);
        if (cleanUrl != null) {
            if (cleanUrl.length() > 500) {
                throw new ValidationException("Job link must be at most 500 characters");
            }
            String lower = cleanUrl.toLowerCase(Locale.ROOT);
            if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
                throw new ValidationException("Job link must start with http:// or https://");
            }
        }
        app.setJobUrl(cleanUrl);

        String cleanStatus = emptyToNull(status);
        app.setStatus(cleanStatus == null ? JobStatus.APPLIED : parseStatus(cleanStatus));

        app.setAppliedDate(parseDate(appliedDate, "Applied date"));
        app.setFollowUpDate(parseDate(followUpDate, "Follow-up date"));

        String cleanInterview = emptyToNull(interviewAt);
        if (cleanInterview != null) {
            try {
                // Minutes are enough for an interview; dropping seconds keeps the stored value predictable.
                app.setInterviewAt(LocalDateTime.parse(cleanInterview).truncatedTo(ChronoUnit.MINUTES));
            } catch (DateTimeParseException e) {
                throw new ValidationException("Interview must be a date and time like 2026-12-15T14:30");
            }
        }

        // Notes keep their inner spacing and line breaks; only an all-blank value becomes "no notes".
        if (notes != null && !notes.isBlank()) {
            if (notes.length() > 5000) {
                throw new ValidationException("Notes must be at most 5000 characters");
            }
            app.setNotes(notes);
        }
        return app;
    }

    // Optional ISO date: empty means "not set".
    private LocalDate parseDate(String value, String label) {
        String clean = emptyToNull(value);
        if (clean == null) {
            return null;
        }
        try {
            return LocalDate.parse(clean);
        } catch (DateTimeParseException e) {
            throw new ValidationException(label + " must be a date like 2026-12-01");
        }
    }

    private JobStatus parseStatus(String status) {
        try {
            return JobStatus.valueOf(status.trim());
        } catch (IllegalArgumentException e) {
            throw new ValidationException("Status must be one of APPLIED, INTERVIEW, OFFER, REJECTED");
        }
    }

    private String requireText(String value, String label, int maxLength) {
        String clean = emptyToNull(value);
        if (clean == null) {
            throw new ValidationException(label + " is required");
        }
        if (clean.length() > maxLength) {
            throw new ValidationException(label + " must be at most " + maxLength + " characters");
        }
        return clean;
    }

    // Trims the value; an empty result counts as "not given".
    private String emptyToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
