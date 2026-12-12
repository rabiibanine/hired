package com.hired.dao;

import com.hired.model.JobApplication;
import com.hired.model.JobStatus;
import jakarta.annotation.Resource;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import javax.sql.DataSource;

/**
 * Every query includes "user_id = ?", so a user can only ever read or change their own rows.
 * A row owned by someone else looks exactly like a row that does not exist.
 */
@ApplicationScoped
public class JobApplicationDAO {

    private static final String SELECT_COLUMNS =
        "SELECT id, company, position, job_url, status, applied_date, interview_at, follow_up_date, notes, archived_at,"
        + " created_at, updated_at,"
        + " (SELECT MAX(e.changed_at) FROM application_events e WHERE e.application_id = job_applications.id)"
        + " AS status_changed_at"
        + " FROM job_applications";

    // MySQL sorts NULL dates last in DESC order; id breaks ties between rows created in the same second.
    private static final String ORDER_BY = " ORDER BY applied_date DESC, created_at DESC, id DESC";

    @Resource(lookup = "java:jboss/datasources/HiredDS")
    private DataSource dataSource;

    @Inject
    private ApplicationEventDAO applicationEventDAO;

    public List<JobApplication> findByUser(long userId) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(SELECT_COLUMNS + " WHERE user_id = ?" + ORDER_BY)) {
            ps.setLong(1, userId);
            return mapRows(ps);
        }
    }

    public List<JobApplication> findByUserAndStatus(long userId, JobStatus status) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                 SELECT_COLUMNS + " WHERE user_id = ? AND status = ?" + ORDER_BY)) {
            ps.setLong(1, userId);
            ps.setString(2, status.name());
            return mapRows(ps);
        }
    }

    /** Returns null when the application does not exist or belongs to another user. */
    public JobApplication findById(long userId, long id) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(SELECT_COLUMNS + " WHERE id = ? AND user_id = ?")) {
            ps.setLong(1, id);
            ps.setLong(2, userId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    /**
     * Inserts the application and its first status-history event in one transaction, and returns the
     * application as stored, with id and timestamps set by the database.
     */
    public JobApplication create(long userId, JobApplication app) throws SQLException {
        long id;
        try (Connection conn = dataSource.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement ps = conn.prepareStatement(
                     "INSERT INTO job_applications (user_id, company, position, job_url, status, applied_date,"
                     + " interview_at, follow_up_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                     Statement.RETURN_GENERATED_KEYS)) {
                ps.setLong(1, userId);
                setFields(ps, app, 2);
                ps.executeUpdate();
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    keys.next();
                    id = keys.getLong(1);
                }
                applicationEventDAO.insert(conn, id, app.getStatus());
                conn.commit();
            } catch (SQLException e) {
                // Either both rows are saved or neither is.
                conn.rollback();
                throw e;
            } finally {
                // The connection goes back to a shared pool: leave it as the next user expects.
                conn.setAutoCommit(true);
            }
        }
        return findById(userId, id);
    }

    /**
     * Replaces all editable fields and, when the status changes, records a status-history event, all in one
     * transaction. Returns the updated application, or null when not found for this user.
     */
    public JobApplication update(long userId, long id, JobApplication app) throws SQLException {
        try (Connection conn = dataSource.getConnection()) {
            conn.setAutoCommit(false);
            try {
                // FOR UPDATE locks the row until commit, so two saves at once cannot both miss a status change.
                String oldStatus = null;
                try (PreparedStatement ps = conn.prepareStatement(
                         "SELECT status FROM job_applications WHERE id = ? AND user_id = ? FOR UPDATE")) {
                    ps.setLong(1, id);
                    ps.setLong(2, userId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (rs.next()) {
                            oldStatus = rs.getString("status");
                        }
                    }
                }
                if (oldStatus == null) {
                    conn.rollback();
                    return null;
                }

                try (PreparedStatement ps = conn.prepareStatement(
                         "UPDATE job_applications SET company = ?, position = ?, job_url = ?, status = ?,"
                         + " applied_date = ?, interview_at = ?, follow_up_date = ?, notes = ?"
                         + " WHERE id = ? AND user_id = ?")) {
                    setFields(ps, app, 1);
                    ps.setLong(9, id);
                    ps.setLong(10, userId);
                    ps.executeUpdate();
                }
                if (!oldStatus.equals(app.getStatus().name())) {
                    applicationEventDAO.insert(conn, id, app.getStatus());
                }
                conn.commit();
            } catch (SQLException e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
        return findById(userId, id);
    }

    /**
     * Sets archived_at to now (archive) or back to NULL (restore). Archiving an archived application keeps its
     * original date. Returns the application, or null when not found for this user.
     */
    public JobApplication setArchived(long userId, long id, boolean archived) throws SQLException {
        String sql = archived
            ? "UPDATE job_applications SET archived_at = COALESCE(archived_at, CURRENT_TIMESTAMP) WHERE id = ? AND user_id = ?"
            : "UPDATE job_applications SET archived_at = NULL WHERE id = ? AND user_id = ?";
        int rows;
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, id);
            ps.setLong(2, userId);
            rows = ps.executeUpdate();
        }
        return rows == 0 ? null : findById(userId, id);
    }

    /** Returns false when the application does not exist or belongs to another user. */
    public boolean delete(long userId, long id) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                 "DELETE FROM job_applications WHERE id = ? AND user_id = ?")) {
            ps.setLong(1, id);
            ps.setLong(2, userId);
            return ps.executeUpdate() > 0;
        }
    }

    // Sets the eight editable columns, in table order, starting at parameter index "first".
    private void setFields(PreparedStatement ps, JobApplication app, int first) throws SQLException {
        ps.setString(first, app.getCompany());
        ps.setString(first + 1, app.getPosition());
        ps.setString(first + 2, app.getJobUrl());
        ps.setString(first + 3, app.getStatus().name());
        ps.setObject(first + 4, app.getAppliedDate());
        ps.setObject(first + 5, app.getInterviewAt());
        ps.setObject(first + 6, app.getFollowUpDate());
        ps.setString(first + 7, app.getNotes());
    }

    private List<JobApplication> mapRows(PreparedStatement ps) throws SQLException {
        List<JobApplication> apps = new ArrayList<>();
        try (ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                apps.add(mapRow(rs));
            }
        }
        return apps;
    }

    private JobApplication mapRow(ResultSet rs) throws SQLException {
        JobApplication app = new JobApplication();
        app.setId(rs.getLong("id"));
        app.setCompany(rs.getString("company"));
        app.setPosition(rs.getString("position"));
        app.setJobUrl(rs.getString("job_url"));
        app.setStatus(JobStatus.valueOf(rs.getString("status")));
        app.setAppliedDate(rs.getObject("applied_date", LocalDate.class));
        app.setInterviewAt(rs.getObject("interview_at", LocalDateTime.class));
        app.setFollowUpDate(rs.getObject("follow_up_date", LocalDate.class));
        app.setNotes(rs.getString("notes"));
        app.setArchivedAt(rs.getObject("archived_at", LocalDateTime.class));
        app.setCreatedAt(rs.getObject("created_at", LocalDateTime.class));
        app.setUpdatedAt(rs.getObject("updated_at", LocalDateTime.class));
        app.setStatusChangedAt(rs.getObject("status_changed_at", LocalDateTime.class));
        return app;
    }
}
