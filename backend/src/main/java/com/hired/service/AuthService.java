package com.hired.service;

import com.hired.dao.UserDAO;
import com.hired.model.User;
import com.hired.util.PasswordUtil;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import java.sql.SQLException;
import java.sql.SQLIntegrityConstraintViolationException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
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

    /** Turns Discover sharing on or off and returns the updated user, or null when the user no longer exists. */
    public User updateSharing(long userId, Boolean share) throws SQLException {
        if (share == null) {
            throw new ValidationException("shareApplications must be true or false");
        }
        return userDAO.updateShareApplications(userId, share) ? userDAO.findById(userId) : null;
    }

    /**
     * Saves the view preferences that are given (a missing one stays as it is) and returns the updated user, or null
     * when the user no longer exists.
     */
    public User updatePreferences(long userId, String applicationsView, String upcomingView) throws SQLException {
        if (applicationsView == null && upcomingView == null) {
            throw new ValidationException("Send applicationsView or upcomingView");
        }
        if (applicationsView != null && !"BOARD".equals(applicationsView) && !"LIST".equals(applicationsView)) {
            throw new ValidationException("applicationsView must be BOARD or LIST");
        }
        if (upcomingView != null && !"LIST".equals(upcomingView) && !"CALENDAR".equals(upcomingView)) {
            throw new ValidationException("upcomingView must be LIST or CALENDAR");
        }
        return userDAO.updatePreferences(userId, applicationsView, upcomingView) ? userDAO.findById(userId) : null;
    }

    /**
     * Replaces the kinds of jobs the user is looking for and returns the updated user, or null when the user no
     * longer exists. An empty list clears them.
     */
    public User updateJobInterests(long userId, List<?> interests) throws SQLException {
        return userDAO.updateJobInterests(userId, cleanInterests(interests)) ? userDAO.findById(userId) : null;
    }

    static final int MAX_INTERESTS = 10;
    static final int MAX_INTEREST_LENGTH = 50;

    /**
     * Trims each entry, splits entries that contain commas (they are stored comma-separated), drops empty ones and
     * case-insensitive duplicates. Package-private and static so it can be unit tested without a database.
     */
    static List<String> cleanInterests(List<?> interests) {
        if (interests == null) {
            throw new ValidationException("jobInterests must be a list of texts");
        }
        List<String> clean = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (Object entry : interests) {
            if (!(entry instanceof String)) {
                throw new ValidationException("jobInterests must be a list of texts");
            }
            for (String part : ((String) entry).split(",")) {
                String interest = part.trim().replaceAll("\\s+", " ");
                if (interest.isEmpty() || !seen.add(interest.toLowerCase(Locale.ROOT))) {
                    continue;
                }
                if (interest.length() > MAX_INTEREST_LENGTH) {
                    throw new ValidationException("Each job interest must be at most " + MAX_INTEREST_LENGTH + " characters");
                }
                clean.add(interest);
            }
        }
        if (clean.size() > MAX_INTERESTS) {
            throw new ValidationException("Choose at most " + MAX_INTERESTS + " job interests");
        }
        return clean;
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
