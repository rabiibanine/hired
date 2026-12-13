package com.hired.service;

import com.hired.dao.MailAccountDAO;
import com.hired.model.MailAccount;
import com.hired.service.MailboxReader.Position;
import com.hired.util.CryptoUtil;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import java.security.GeneralSecurityException;
import java.sql.SQLException;
import java.util.Locale;
import java.util.regex.Pattern;
import javax.crypto.SecretKey;

/**
 * Connecting and disconnecting a user's mailbox for email sync. The mailbox password is stored encrypted
 * (CryptoUtil, key MAIL_ENCRYPTION_KEY from .env), bound to the user's id, and never returned by the API.
 */
@ApplicationScoped
public class MailboxService {

    // IMAP over SSL. Real mail servers (Gmail: imap.gmail.com) are only reached on this port, with SSL, so the
    // server cannot be used to probe other services (the database, for example) by entering their address.
    static final int IMAPS_PORT = 993;
    private static final Pattern HOST = Pattern.compile("^[A-Za-z0-9.-]{1,253}$");

    @Inject
    private MailAccountDAO dao;

    @Inject
    private MailboxReader reader;

    /** The connected mailbox (without its password), or null. */
    public MailAccount find(long userId) throws SQLException {
        return dao.findByUser(userId);
    }

    /**
     * Tests the login, then stores the mailbox (replacing a previous one). Only emails that arrive from now on are
     * read later. Throws MailUnavailableException when the server is unreachable or refuses the login.
     */
    public MailAccount connect(long userId, String host, Integer port, String username, String password)
            throws SQLException {
        String cleanHost = host == null ? "" : host.trim().toLowerCase(Locale.ROOT);
        String cleanUsername = username == null ? "" : username.trim();
        boolean ssl = checkServer(cleanHost, port, System.getenv("MAIL_TEST_SERVER"));
        if (cleanUsername.isEmpty() || cleanUsername.length() > 255) {
            throw new ValidationException("Email address is required (at most 255 characters)");
        }
        if (password == null || password.isEmpty() || password.length() > 500) {
            throw new ValidationException("Password is required (at most 500 characters)");
        }
        SecretKey key = encryptionKey();
        Position position = reader.connect(cleanHost, port, ssl, cleanUsername, password);

        MailAccount account = new MailAccount();
        account.setUserId(userId);
        account.setImapHost(cleanHost);
        account.setImapPort(port);
        account.setUseSsl(ssl);
        account.setUsername(cleanUsername);
        account.setPasswordEncrypted(CryptoUtil.encrypt(password, key, context(userId)));
        account.setUidValidity(position.uidValidity());
        account.setLastUid(position.lastUid());
        dao.save(account);
        return dao.findByUser(userId);
    }

    /** False when the server has no valid MAIL_ENCRYPTION_KEY: then mailboxes cannot be connected or checked. */
    public static boolean isConfigured() {
        try {
            CryptoUtil.key(System.getenv("MAIL_ENCRYPTION_KEY"));
            return true;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    /** Returns false when no mailbox was connected. */
    public boolean disconnect(long userId) throws SQLException {
        return dao.delete(userId);
    }

    /** The stored password in plain text, to log in. Fails with a message when it can no longer be read. */
    String password(MailAccount account) {
        try {
            return CryptoUtil.decrypt(account.getPasswordEncrypted(), encryptionKey(), context(account.getUserId()));
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            // The key in .env was changed (or the value was tampered with).
            throw new MailUnavailableException(
                "Hired can no longer read your mailbox password. Please connect your mailbox again.", true, e);
        }
    }

    /**
     * Allowed servers: any host on port 993 with SSL, or exactly the local test mail server from .env (no SSL).
     * Returns whether to use SSL. Package-private and static so it can be unit tested.
     */
    static boolean checkServer(String host, Integer port, String testServer) {
        if (host == null || !HOST.matcher(host).matches()) {
            throw new ValidationException("Mail server must be a host name like imap.gmail.com");
        }
        if (port == null) {
            throw new ValidationException("Port is required");
        }
        if (testServer != null && testServer.equalsIgnoreCase(host + ":" + port)) {
            return false;
        }
        if (port != IMAPS_PORT) {
            throw new ValidationException("Hired connects to mail servers over SSL on port " + IMAPS_PORT
                + " (IMAP), like imap.gmail.com");
        }
        return true;
    }

    private static SecretKey encryptionKey() {
        try {
            return CryptoUtil.key(System.getenv("MAIL_ENCRYPTION_KEY"));
        } catch (IllegalArgumentException e) {
            throw new MailUnavailableException("Email sync is not set up on this server.", false, e);
        }
    }

    // Binds the encrypted password to its user (see CryptoUtil.encrypt).
    private static String context(long userId) {
        return "mail-account:" + userId;
    }
}
