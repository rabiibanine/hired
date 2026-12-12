package com.hired.service;

import com.hired.dao.UserDAO;
import com.hired.model.User;
import com.hired.util.PasswordUtil;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import java.sql.SQLException;
import java.sql.SQLIntegrityConstraintViolationException;
import java.util.Locale;
import java.util.regex.Pattern;

@ApplicationScoped
public class AuthService {

    // Deliberately basic: something@something.something, no spaces.
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    @Inject
    private UserDAO userDAO;

    public User register(String email, String password, String fullName) throws SQLException {
        String cleanEmail = normalizeEmail(email);
        if (cleanEmail.isEmpty()) {
            throw new ValidationException("Email is required");
        }
        if (cleanEmail.length() > 255) {
            throw new ValidationException("Email must be at most 255 characters");
        }
        if (!EMAIL_PATTERN.matcher(cleanEmail).matches()) {
            throw new ValidationException("Email is not valid");
        }
        if (password == null || password.length() < 8) {
            throw new ValidationException("Password must be at least 8 characters");
        }
        String cleanFullName = fullName == null ? "" : fullName.trim();
        if (cleanFullName.isEmpty()) {
            throw new ValidationException("Full name is required");
        }
        if (cleanFullName.length() > 100) {
            throw new ValidationException("Full name must be at most 100 characters");
        }
        if (userDAO.findByEmail(cleanEmail) != null) {
            throw new EmailAlreadyRegisteredException();
        }

        User user = new User();
        user.setEmail(cleanEmail);
        user.setFullName(cleanFullName);
        user.setPasswordHash(PasswordUtil.hash(password));
        try {
            return userDAO.create(user);
        } catch (SQLIntegrityConstraintViolationException e) {
            // Two registrations with the same email at the same moment: the unique key stops the second one.
            throw new EmailAlreadyRegisteredException();
        }
    }

    /** Returns the user, or null when the email or password is wrong (the caller must not say which). */
    public User login(String email, String password) throws SQLException {
        String cleanEmail = normalizeEmail(email);
        if (cleanEmail.isEmpty() || password == null || password.isEmpty()) {
            throw new ValidationException("Email and password are required");
        }
        User user = userDAO.findByEmail(cleanEmail);
        if (user == null || !PasswordUtil.verify(password, user.getPasswordHash())) {
            return null;
        }
        return user;
    }

    /**
     * Replaces the password after checking the current one. Returns false when the user no longer exists.
     * A wrong current password is a ValidationException, so the user gets a clear message.
     */
    public boolean changePassword(long userId, String currentPassword, String newPassword) throws SQLException {
        if (currentPassword == null || currentPassword.isEmpty()) {
            throw new ValidationException("Current password is required");
        }
        checkNewPassword(currentPassword, newPassword);
        User user = userDAO.findById(userId);
        if (user == null) {
            return false;
        }
        if (!PasswordUtil.verify(currentPassword, user.getPasswordHash())) {
            throw new ValidationException("Current password is incorrect");
        }
        // A new salt and hash, exactly as at registration.
        return userDAO.updatePasswordHash(userId, PasswordUtil.hash(newPassword));
    }

    /**
     * Deletes the account and, through the database's cascades, all its applications and history.
     * The password is asked again so a session left open on someone else's screen cannot do this.
     * Returns false when the user no longer exists.
     */
    public boolean deleteAccount(long userId, String password) throws SQLException {
        if (password == null || password.isEmpty()) {
            throw new ValidationException("Password is required");
        }
        User user = userDAO.findById(userId);
        if (user == null) {
            return false;
        }
        if (!PasswordUtil.verify(password, user.getPasswordHash())) {
            throw new ValidationException("Password is incorrect");
        }
        return userDAO.delete(userId);
    }

    // Package-private and static so it can be unit tested without a database.
    static void checkNewPassword(String currentPassword, String newPassword) {
        if (newPassword == null || newPassword.length() < 8) {
            throw new ValidationException("New password must be at least 8 characters");
        }
        if (newPassword.equals(currentPassword)) {
            throw new ValidationException("New password must be different from the current one");
        }
    }

    public User findById(long id) throws SQLException {
        return userDAO.findById(id);
    }

    // Emails are stored trimmed and lowercase, so lookups must use the same form.
    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
