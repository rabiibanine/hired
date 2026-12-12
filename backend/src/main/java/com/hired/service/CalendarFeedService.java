package com.hired.service;

import com.hired.dao.JobApplicationDAO;
import com.hired.dao.UserDAO;
import com.hired.util.CalendarUtil;
import com.hired.util.TokenUtil;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import java.sql.SQLException;
import java.time.LocalDateTime;

/**
 * The calendar subscription. A calendar app cannot log in, so its URL carries a secret instead of a session:
 * the secret is shown to the user once, and only its hash is stored (see TokenUtil).
 */
@ApplicationScoped
public class CalendarFeedService {

    @Inject
    private UserDAO userDAO;

    @Inject
    private JobApplicationDAO applicationDAO;

    /**
     * Creates a new secret for the user's feed and returns it, or null when the user no longer exists.
     * An older link stops working at once, because its hash is replaced.
     */
    public String createLink(long userId) throws SQLException {
        String token = TokenUtil.newToken();
        return userDAO.updateCalendarTokenHash(userId, TokenUtil.hash(token)) ? token : null;
    }

    /** Turns the feed off: every link stops working. Returns false when the user no longer exists. */
    public boolean removeLink(long userId) throws SQLException {
        return userDAO.updateCalendarTokenHash(userId, null);
    }

    /** The .ics feed for the user this secret belongs to, or null when no user has it (wrong, reset or removed). */
    public String feed(String token, LocalDateTime nowUtc) throws SQLException {
        if (!TokenUtil.looksLikeToken(token)) {
            return null;
        }
        Long userId = userDAO.findIdByCalendarTokenHash(TokenUtil.hash(token));
        if (userId == null) {
            return null;
        }
        // The user id comes from the secret, the same way other endpoints take it from the session.
        return CalendarUtil.feed(applicationDAO.findByUser(userId), nowUtc);
    }
}
