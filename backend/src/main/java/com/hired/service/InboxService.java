package com.hired.service;

import com.hired.dao.InboxEmailDAO;
import com.hired.dao.MailAccountDAO;
import com.hired.model.InboxEmail;
import com.hired.model.JobApplication;
import com.hired.model.MailAccount;
import com.hired.model.SmartPasteResult;
import com.hired.model.StatusSuggestion;
import com.hired.service.MailboxReader.IncomingEmail;
import com.hired.service.MailboxReader.Mailbox;
import com.hired.service.MailboxReader.Position;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.logging.Logger;
import java.util.regex.Pattern;

/**
 * Email sync. Checks a user's connected mailbox (MailboxReader), keeps only emails that mention a company the user
 * tracks (the rest are never stored or sent to the AI), lets the AI work out which application the email is about
 * and what changes (the same AiService.classify as smart paste), and keeps the change as a suggestion. Nothing
 * changes in an application until the user clicks Apply.
 */
@ApplicationScoped
public class InboxService {

    private static final Logger LOGGER = Logger.getLogger(InboxService.class.getName());
    private static final int RECENT_SHOWN = 5;
    private static final int MAX_SUBJECT_LENGTH = 255;
    // Free AI tiers often fail for a moment (overloaded, per-minute limit): one more try after a short pause
    // usually works, so an email does not have to wait for the next check.
    private static final int AI_ATTEMPTS = 2;
    private static final long AI_RETRY_PAUSE_MILLIS = 3_000;

    @Inject
    private MailboxReader reader;

    @Inject
    private MailboxService mailboxService;

    @Inject
    private MailAccountDAO mailAccountDAO;

    @Inject
    private InboxEmailDAO inboxDAO;

    @Inject
    private AiService aiService;

    @Inject
    private JobApplicationService applicationService;

    /** Checks every connected mailbox; one failing mailbox does not stop the others. Called by MailPoller. */
    public void checkAll() throws SQLException {
        for (long userId : mailAccountDAO.findAllUserIds()) {
            try {
                checkUser(userId);
            } catch (MailUnavailableException e) {
                // Already recorded on the account (shown in Account settings); no email content involved.
                LOGGER.info("Email sync: a mailbox could not be checked: " + e.getMessage());
            }
        }
    }

    /**
     * Reads the new emails in the user's mailbox (nothing when no mailbox is connected). Returns false when the AI
     * was unavailable: the check then stopped at that email, which is tried again at the next check.
     * synchronized: the hourly check and a "Check now" click at the same moment would otherwise read the same emails
     * twice.
     */
    public synchronized boolean checkUser(long userId) throws SQLException {
        MailAccount account = mailAccountDAO.findByUser(userId);
        if (account == null) {
            return true;
        }
        try {
            List<String> companies = new ArrayList<>();
            for (JobApplication app : applicationService.list(userId, null)) {
                companies.add(app.getCompany());
            }
            LocalDate today = LocalDate.now();
            Mailbox mailbox = new Mailbox(account.getImapHost(), account.getImapPort(), account.isUseSsl(),
                account.getUsername(), mailboxService.password(account),
                new Position(account.getUidValidity(), account.getLastUid()));
            boolean[] aiBusy = {false};
            reader.readNewer(mailbox,
                email -> {
                    boolean done = handle(userId, companies, email, today);
                    aiBusy[0] = !done;
                    return done;
                },
                position -> mailAccountDAO.updatePosition(userId, position.uidValidity(), position.lastUid()));
            mailAccountDAO.updateCheckResult(userId, null);
            return !aiBusy[0];
        } catch (MailUnavailableException e) {
            mailAccountDAO.updateCheckResult(userId, e.getMessage());
            throw e;
        }
    }

    /** True when the email is done (stored or skipped), false when it must be tried again (the AI is unavailable). */
    boolean handle(long userId, Collection<String> companies, IncomingEmail email, LocalDate today)
            throws SQLException {
        if (inboxDAO.existsByMessageId(userId, email.messageId())) {
            return true;
        }
        // The privacy filter: an email that names none of the user's companies is not about their job search.
        // It is neither stored nor sent to the AI.
        if (!mentionsCompany(email.subject() + "\n" + email.text(), companies)) {
            return true;
        }
        String subject = truncate(email.subject(), MAX_SUBJECT_LENGTH);
        String text = truncate("Subject: " + email.subject() + "\n\n" + email.text(), AiService.MAX_TEXT_LENGTH);
        SmartPasteResult result = null;
        for (int attempt = 1; result == null; attempt++) {
            try {
                result = aiService.classify(userId, text, null, null, today.toString());
            } catch (AiUnavailableException e) {
                if (attempt >= AI_ATTEMPTS || !e.isConfigured()) {
                    LOGGER.info("Email sync: the AI is unavailable; the email is tried again at the next check");
                    return false;
                }
                pause();
            } catch (ValidationException e) {
                inboxDAO.insert(userId, email.messageId(), subject, null, null, InboxEmail.IGNORED);
                return true;
            }
        }

        JobApplication app = null;
        if (SmartPasteResult.EMAIL.equals(result.getKind()) && result.getApplicationId() != null) {
            app = applicationService.findById(userId, result.getApplicationId());
        }
        StatusSuggestion changes = app == null ? null : onlyChanges(app, result.getSuggestion());
        inboxDAO.insert(userId, email.messageId(), subject, app == null ? null : app.getId(), changes,
            changes == null ? InboxEmail.IGNORED : InboxEmail.PENDING);
        return true;
    }

    /**
     * True when the text names one of the companies as a whole word, ignoring case: "Acme" matches "Interview at
     * ACME Corp" but not "Acmeville". Package-private and static so it can be unit tested.
     */
    static boolean mentionsCompany(String text, Collection<String> companies) {
        String lower = text.toLowerCase(Locale.ROOT);
        for (String company : companies) {
            String name = company == null ? "" : company.trim().toLowerCase(Locale.ROOT);
            if (name.length() < 2) {
                continue;
            }
            Pattern word = Pattern.compile("(?<![\\p{L}\\p{N}])" + Pattern.quote(name) + "(?![\\p{L}\\p{N}])");
            if (word.matcher(lower).find()) {
                return true;
            }
        }
        return false;
    }

    /**
     * The part of the AI's suggestion that would change something in the application, or null when nothing would:
     * an email that only repeats what the user already entered needs no attention.
     */
    static StatusSuggestion onlyChanges(JobApplication app, StatusSuggestion suggestion) {
        if (suggestion == null) {
            return null;
        }
        StatusSuggestion changes = new StatusSuggestion();
        boolean any = false;
        if (suggestion.getStatus() != null && suggestion.getStatus() != app.getStatus()) {
            changes.setStatus(suggestion.getStatus());
            any = true;
        }
        if (suggestion.getInterviewAt() != null && !suggestion.getInterviewAt().equals(app.getInterviewAt())) {
            changes.setInterviewAt(suggestion.getInterviewAt());
            any = true;
        }
        if (suggestion.getFollowUpDate() != null && !suggestion.getFollowUpDate().equals(app.getFollowUpDate())) {
            changes.setFollowUpDate(suggestion.getFollowUpDate());
            any = true;
        }
        if (!any) {
            return null;
        }
        changes.setReason(truncate(suggestion.getReason(), 500));
        return changes;
    }

    /** What the dashboard shows: whether a mailbox is connected, the pending suggestions, the latest handled emails. */
    public Map<String, Object> inbox(long userId) throws SQLException {
        MailAccount account = mailAccountDAO.findByUser(userId);
        Map<String, Object> inbox = new LinkedHashMap<>();
        inbox.put("connected", account != null);
        inbox.put("lastCheckedAt", account == null ? null : account.getLastCheckedAt());
        inbox.put("lastError", account == null ? null : account.getLastError());
        inbox.put("pending", inboxDAO.findPending(userId));
        inbox.put("recent", inboxDAO.findRecentHandled(userId, RECENT_SHOWN));
        return inbox;
    }

    /**
     * Saves the suggested change to the application, through the normal update (so validation and the status
     * history work as for any edit), and marks the email applied. Returns the updated application, or null when
     * the email is not the user's, not pending, or its application is gone.
     */
    public JobApplication apply(long userId, long emailId) throws SQLException {
        InboxEmail email = inboxDAO.findById(userId, emailId);
        if (email == null || !InboxEmail.PENDING.equals(email.getState()) || email.getApplicationId() == null) {
            return null;
        }
        JobApplication app = applicationService.findById(userId, email.getApplicationId());
        if (app == null) {
            return null;
        }
        StatusSuggestion change = email.getSuggestion();
        JobApplication updated = applicationService.update(userId, app.getId(), app.getCompany(), app.getPosition(),
            app.getJobUrl(),
            Objects.requireNonNullElse(change.getStatus(), app.getStatus()).name(),
            toText(app.getAppliedDate()),
            toText(change.getInterviewAt() != null ? change.getInterviewAt() : app.getInterviewAt()),
            toText(change.getFollowUpDate() != null ? change.getFollowUpDate() : app.getFollowUpDate()),
            app.getNotes());
        inboxDAO.resolve(userId, emailId, InboxEmail.APPLIED);
        return updated;
    }

    /** Returns false when the email is not the user's or no longer pending. */
    public boolean dismiss(long userId, long emailId) throws SQLException {
        return inboxDAO.resolve(userId, emailId, InboxEmail.DISMISSED);
    }

    private static void pause() {
        try {
            Thread.sleep(AI_RETRY_PAUSE_MILLIS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private static String toText(Object value) {
        return value == null ? null : value.toString();
    }

    private static String truncate(String text, int max) {
        if (text == null) {
            return null;
        }
        return text.length() <= max ? text : text.substring(0, max);
    }
}
