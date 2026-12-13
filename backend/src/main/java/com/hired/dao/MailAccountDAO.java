package com.hired.dao;

import com.hired.model.MailAccount;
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

@ApplicationScoped
public class MailAccountDAO {

    private static final String SELECT_COLUMNS = "SELECT user_id, imap_host, imap_port, use_ssl, username, "
        + "password_encrypted, uid_validity, last_uid, connected_at, last_checked_at, last_error FROM mail_accounts";

    @Resource(lookup = "java:jboss/datasources/HiredDS")
    private DataSource dataSource;

    public MailAccount findByUser(long userId) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(SELECT_COLUMNS + " WHERE user_id = ?")) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    /** The ids of every user with a connected mailbox, for the hourly check. */
    public List<Long> findAllUserIds() throws SQLException {
        List<Long> ids = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT user_id FROM mail_accounts ORDER BY user_id");
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                ids.add(rs.getLong("user_id"));
            }
        }
        return ids;
    }

    /** Connects a mailbox, replacing the user's previous one. */
    public void save(MailAccount account) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("""
                 INSERT INTO mail_accounts (user_id, imap_host, imap_port, use_ssl, username, password_encrypted,
                     uid_validity, last_uid)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE imap_host = VALUES(imap_host), imap_port = VALUES(imap_port),
                     use_ssl = VALUES(use_ssl), username = VALUES(username),
                     password_encrypted = VALUES(password_encrypted), uid_validity = VALUES(uid_validity),
                     last_uid = VALUES(last_uid), connected_at = CURRENT_TIMESTAMP, last_checked_at = NULL,
                     last_error = NULL
                 """)) {
            ps.setLong(1, account.getUserId());
            ps.setString(2, account.getImapHost());
            ps.setInt(3, account.getImapPort());
            ps.setBoolean(4, account.isUseSsl());
            ps.setString(5, account.getUsername());
            ps.setString(6, account.getPasswordEncrypted());
            ps.setLong(7, account.getUidValidity());
            ps.setLong(8, account.getLastUid());
            ps.executeUpdate();
        }
    }

    /** Remembers how far the mailbox was read, right after each email, so a failure later never reads it again. */
    public void updatePosition(long userId, long uidValidity, long lastUid) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                 "UPDATE mail_accounts SET uid_validity = ?, last_uid = ? WHERE user_id = ?")) {
            ps.setLong(1, uidValidity);
            ps.setLong(2, lastUid);
            ps.setLong(3, userId);
            ps.executeUpdate();
        }
    }

    /** Records the end of a check: its time and its error message (null when it worked). */
    public void updateCheckResult(long userId, String error) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                 "UPDATE mail_accounts SET last_checked_at = CURRENT_TIMESTAMP, last_error = ? WHERE user_id = ?")) {
            ps.setString(1, error);
            ps.setLong(2, userId);
            ps.executeUpdate();
        }
    }

    /** Disconnects: the stored password is deleted with the row. Returns false when nothing was connected. */
    public boolean delete(long userId) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("DELETE FROM mail_accounts WHERE user_id = ?")) {
            ps.setLong(1, userId);
            return ps.executeUpdate() > 0;
        }
    }

    private MailAccount mapRow(ResultSet rs) throws SQLException {
        MailAccount account = new MailAccount();
        account.setUserId(rs.getLong("user_id"));
        account.setImapHost(rs.getString("imap_host"));
        account.setImapPort(rs.getInt("imap_port"));
        account.setUseSsl(rs.getBoolean("use_ssl"));
        account.setUsername(rs.getString("username"));
        account.setPasswordEncrypted(rs.getString("password_encrypted"));
        account.setUidValidity(rs.getLong("uid_validity"));
        account.setLastUid(rs.getLong("last_uid"));
        account.setConnectedAt(rs.getObject("connected_at", LocalDateTime.class));
        account.setLastCheckedAt(rs.getObject("last_checked_at", LocalDateTime.class));
        account.setLastError(rs.getString("last_error"));
        return account;
    }
}
