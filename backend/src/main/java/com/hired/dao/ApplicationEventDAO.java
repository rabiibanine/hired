package com.hired.dao;

import com.hired.model.ApplicationEvent;
import com.hired.model.JobStatus;
import jakarta.annotation.Resource;
import jakarta.enterprise.context.ApplicationScoped;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import javax.sql.DataSource;

/**
 * Status history (table application_events). The table has no user_id, so every read joins
 * job_applications and filters on its user_id: a user only ever sees the history of their own applications.
 */
@ApplicationScoped
public class ApplicationEventDAO {

    private static final String SELECT_FOR_USER =
        "SELECT e.application_id, e.status, e.changed_at FROM application_events e"
        + " JOIN job_applications a ON a.id = e.application_id"
        + " WHERE a.user_id = ?";

    // Oldest first; id breaks ties between events written in the same second.
    private static final String ORDER_BY = " ORDER BY e.changed_at, e.id";

    @Resource(lookup = "java:jboss/datasources/HiredDS")
    private DataSource dataSource;

    /**
     * Records that an application got a status. Takes the caller's connection instead of opening one,
     * so JobApplicationDAO can write the application and its event in one transaction.
     */
    public void insert(Connection conn, long applicationId, JobStatus status) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
                 "INSERT INTO application_events (application_id, status) VALUES (?, ?)")) {
            ps.setLong(1, applicationId);
            ps.setString(2, status.name());
            ps.executeUpdate();
        }
    }

    /** The whole status history of all the user's applications. */
    public List<ApplicationEvent> findByUser(long userId) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(SELECT_FOR_USER + ORDER_BY)) {
            ps.setLong(1, userId);
            return mapRows(ps);
        }
    }

    /** The history of one application; empty when it does not exist or belongs to another user. */
    public List<ApplicationEvent> findByApplication(long userId, long applicationId) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(SELECT_FOR_USER + " AND e.application_id = ?" + ORDER_BY)) {
            ps.setLong(1, userId);
            ps.setLong(2, applicationId);
            return mapRows(ps);
        }
    }

    private List<ApplicationEvent> mapRows(PreparedStatement ps) throws SQLException {
        List<ApplicationEvent> events = new ArrayList<>();
        try (ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                ApplicationEvent event = new ApplicationEvent();
                event.setApplicationId(rs.getLong("application_id"));
                event.setStatus(JobStatus.valueOf(rs.getString("status")));
                event.setChangedAt(rs.getObject("changed_at", LocalDateTime.class));
                events.add(event);
            }
        }
        return events;
    }
}
