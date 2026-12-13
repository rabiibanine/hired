package com.hired.dao;

import com.hired.model.InboxEmail;
import com.hired.model.JobStatus;
import com.hired.model.StatusSuggestion;
import jakarta.annotation.Resource;
import jakarta.enterprise.context.ApplicationScoped;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import javax.sql.DataSource;

@ApplicationScoped
public class InboxEmailDAO {

    // The application's company, position and status come from job_applications, so they are always current.
    private static final String SELECT_COLUMNS = """
        SELECT i.id, i.subject, i.received_at, i.application_id, a.company, a.position, a.status,
               i.suggested_status, i.suggested_interview_at, i.suggested_follow_up_date, i.reason, i.state
        FROM inbox_emails i
        LEFT JOIN job_applications a ON a.id = i.application_id AND a.user_id = i.user_id
        """;

    @Resource(lookup = "java:jboss/datasources/HiredDS")
    private DataSource dataSource;

    /** True when this email (by its Message-ID header) was already processed for this user. */
    public boolean existsByMessageId(long userId, String messageId) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                 "SELECT 1 FROM inbox_emails WHERE user_id = ? AND message_id = ?")) {
            ps.setLong(1, userId);
            ps.setString(2, messageId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    public void insert(long userId, String messageId, String subject, Long applicationId, StatusSuggestion suggestion,
                       String state) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("""
                 INSERT INTO inbox_emails (user_id, message_id, subject, application_id, suggested_status,
                     suggested_interview_at, suggested_follow_up_date, reason, state)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                 """)) {
            ps.setLong(1, userId);
            ps.setString(2, messageId);
            ps.setString(3, subject);
            ps.setObject(4, applicationId);
            ps.setString(5, suggestion == null || suggestion.getStatus() == null ? null : suggestion.getStatus().name());
            ps.setObject(6, suggestion == null ? null : suggestion.getInterviewAt());
            ps.setObject(7, suggestion == null ? null : suggestion.getFollowUpDate());
            ps.setString(8, suggestion == null ? null : suggestion.getReason());
            ps.setString(9, state);
            ps.executeUpdate();
        }
    }

    /** The user's pending suggestions, oldest first (the order they arrived). */
    public List<InboxEmail> findPending(long userId) throws SQLException {
        return findList(SELECT_COLUMNS + " WHERE i.user_id = ? AND i.state = 'PENDING' ORDER BY i.received_at, i.id",
            userId, 100);
    }

    /** The user's latest handled emails (applied, dismissed or ignored), newest first. */
    public List<InboxEmail> findRecentHandled(long userId, int limit) throws SQLException {
        return findList(SELECT_COLUMNS
            + " WHERE i.user_id = ? AND i.state <> 'PENDING' ORDER BY i.received_at DESC, i.id DESC", userId, limit);
    }

    // The SQL is one of the two fixed queries above; only the user id and the limit are parameters.
    private List<InboxEmail> findList(String sql, long userId, int limit) throws SQLException {
        List<InboxEmail> emails = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql + " LIMIT ?")) {
            ps.setLong(1, userId);
            ps.setInt(2, limit);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    emails.add(mapRow(rs));
                }
            }
        }
        return emails;
    }

    public InboxEmail findById(long userId, long id) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(SELECT_COLUMNS + " WHERE i.user_id = ? AND i.id = ?")) {
            ps.setLong(1, userId);
            ps.setLong(2, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    /**
     * Moves a pending email to APPLIED or DISMISSED. Returns false when it is not the user's or no longer pending,
     * so a double click cannot apply the same change twice.
     */
    public boolean resolve(long userId, long id, String state) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                 "UPDATE inbox_emails SET state = ? WHERE id = ? AND user_id = ? AND state = 'PENDING'")) {
            ps.setString(1, state);
            ps.setLong(2, id);
            ps.setLong(3, userId);
            return ps.executeUpdate() > 0;
        }
    }

    private InboxEmail mapRow(ResultSet rs) throws SQLException {
        InboxEmail email = new InboxEmail();
        email.setId(rs.getLong("id"));
        email.setSubject(rs.getString("subject"));
        email.setReceivedAt(rs.getObject("received_at", LocalDateTime.class));
        email.setApplicationId(rs.getObject("application_id", Long.class));
        email.setCompany(rs.getString("company"));
        email.setPosition(rs.getString("position"));
        String status = rs.getString("status");
        email.setCurrentStatus(status == null ? null : JobStatus.valueOf(status));
        StatusSuggestion suggestion = new StatusSuggestion();
        String suggested = rs.getString("suggested_status");
        suggestion.setStatus(suggested == null ? null : JobStatus.valueOf(suggested));
        suggestion.setInterviewAt(rs.getObject("suggested_interview_at", LocalDateTime.class));
        suggestion.setFollowUpDate(rs.getObject("suggested_follow_up_date", LocalDate.class));
        suggestion.setReason(rs.getString("reason"));
        email.setSuggestion(suggestion);
        email.setState(rs.getString("state"));
        return email;
    }
}
