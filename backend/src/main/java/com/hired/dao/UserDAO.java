package com.hired.dao;

import com.hired.model.User;
import jakarta.annotation.Resource;
import jakarta.enterprise.context.ApplicationScoped;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import javax.sql.DataSource;

@ApplicationScoped
public class UserDAO {

    private static final String SELECT_COLUMNS = "SELECT id, email, full_name, password_hash, share_applications, job_interests, applications_view, upcoming_view, avatar_url, "
        + "calendar_token_hash IS NOT NULL AS calendar_feed_active, created_at FROM users";

    @Resource(lookup = "java:jboss/datasources/HiredDS")
    private DataSource dataSource;

    public User findById(long id) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(SELECT_COLUMNS + " WHERE id = ?")) {
            ps.setLong(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    public User findByEmail(String email) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(SELECT_COLUMNS + " WHERE email = ?")) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    /** Inserts the user and returns it as stored, with the id and created_at set by the database. */
    public User create(User user) throws SQLException {
        long id;
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                 "INSERT INTO users (email, full_name, password_hash) VALUES (?, ?, ?)",
                 Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, user.getEmail());
            ps.setString(2, user.getFullName());
            ps.setString(3, user.getPasswordHash());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                keys.next();
                id = keys.getLong(1);
            }
        }
        return findById(id);
    }

    /** Returns false when the user no longer exists. */
    public boolean updatePasswordHash(long id, String passwordHash) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("UPDATE users SET password_hash = ? WHERE id = ?")) {
            ps.setString(1, passwordHash);
            ps.setLong(2, id);
            return ps.executeUpdate() > 0;
        }
    }

    /** Turns Discover sharing on or off. Returns false when the user no longer exists. */
    public boolean updateShareApplications(long id, boolean share) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("UPDATE users SET share_applications = ? WHERE id = ?")) {
            ps.setBoolean(1, share);
            ps.setLong(2, id);
            return ps.executeUpdate() > 0;
        }
    }

    /**
     * Saves the view preferences; a null value keeps the stored one (COALESCE), so one fixed query saves either or
     * both. Returns false when the user no longer exists.
     */
    public boolean updatePreferences(long id, String applicationsView, String upcomingView) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("UPDATE users SET "
                 + "applications_view = COALESCE(?, applications_view), upcoming_view = COALESCE(?, upcoming_view) "
                 + "WHERE id = ?")) {
            ps.setString(1, applicationsView);
            ps.setString(2, upcomingView);
            ps.setLong(3, id);
            return ps.executeUpdate() > 0;
        }
    }

    /** Replaces the job interests (stored comma-separated). Returns false when the user no longer exists. */
    public boolean updateJobInterests(long id, List<String> interests) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("UPDATE users SET job_interests = ? WHERE id = ?")) {
            ps.setString(1, interests.isEmpty() ? null : String.join(",", interests));
            ps.setLong(2, id);
            return ps.executeUpdate() > 0;
        }
    }

    /**
     * Stores the hash of a new calendar feed secret (replacing the old one, which then stops working), or removes
     * it with null. Returns false when the user no longer exists.
     */
    public boolean updateCalendarTokenHash(long id, String tokenHash) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("UPDATE users SET calendar_token_hash = ? WHERE id = ?")) {
            ps.setString(1, tokenHash);
            ps.setLong(2, id);
            return ps.executeUpdate() > 0;
        }
    }

    /** The id of the user whose calendar feed secret has this hash, or null when no user has it. */
    public Long findIdByCalendarTokenHash(String tokenHash) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT id FROM users WHERE calendar_token_hash = ?")) {
            ps.setString(1, tokenHash);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getLong("id") : null;
            }
        }
    }

    /**
     * Deletes the user. The foreign keys cascade, so MySQL also deletes their applications and those
     * applications' status history in the same statement. Returns false when the user no longer exists.
     */
    public boolean delete(long id) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("DELETE FROM users WHERE id = ?")) {
            ps.setLong(1, id);
            return ps.executeUpdate() > 0;
        }
    }

    private User mapRow(ResultSet rs) throws SQLException {
        User user = new User();
        user.setId(rs.getLong("id"));
        user.setEmail(rs.getString("email"));
        user.setFullName(rs.getString("full_name"));
        user.setAvatarUrl(rs.getString("avatar_url"));
        user.setPasswordHash(rs.getString("password_hash"));
        user.setShareApplications(rs.getBoolean("share_applications"));
        List<String> interests = new ArrayList<>();
        String stored = rs.getString("job_interests");
        if (stored != null) {
            interests.addAll(List.of(stored.split(",")));
        }
        user.setJobInterests(interests);
        user.setApplicationsView(rs.getString("applications_view"));
        user.setUpcomingView(rs.getString("upcoming_view"));
        user.setCalendarFeedActive(rs.getBoolean("calendar_feed_active"));
        user.setCreatedAt(rs.getObject("created_at", LocalDateTime.class));
        return user;
    }
}
