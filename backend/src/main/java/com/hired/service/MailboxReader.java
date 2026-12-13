package com.hired.service;

import com.hired.util.MailTextUtil;
import com.hired.util.TokenUtil;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.mail.AuthenticationFailedException;
import jakarta.mail.Folder;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.Session;
import jakarta.mail.Store;
import jakarta.mail.UIDFolder;
import jakarta.mail.internet.MimeMessage;
import java.io.IOException;
import java.util.Properties;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * Reads a user's mailbox over IMAP (Jakarta Mail), logged in as the user. The only class that talks to mail servers,
 * the way GeminiClient is the only one that talks to Gemini.
 * The inbox is opened read-only and emails are fetched with peek, so Hired never marks the user's emails as read
 * or changes anything in the mailbox.
 * Emails are found by IMAP UID (a number the server gives each email, increasing): Hired remembers the newest UID it
 * looked at and only reads newer ones.
 */
@ApplicationScoped
public class MailboxReader {

    /** Where a mailbox was read up to: its UIDVALIDITY and the newest UID already looked at. */
    public record Position(long uidValidity, long lastUid) {
    }

    /** One email, reduced to what Hired needs. */
    public record IncomingEmail(String messageId, String subject, String text) {
    }

    /** Server, login and the position to continue from. */
    public record Mailbox(String host, int port, boolean ssl, String username, String password, Position position) {
    }

    /** Decides what happens to one email. Returns true when it is done, false to stop and try it again next time. */
    @FunctionalInterface
    public interface Handler {
        boolean handle(IncomingEmail email) throws Exception;
    }

    /** Called after each email that is done, so the position is saved even if a later email fails. */
    @FunctionalInterface
    public interface ProgressListener {
        void done(Position position) throws Exception;
    }

    private static final Logger LOGGER = Logger.getLogger(MailboxReader.class.getName());
    private static final int TIMEOUT_MILLIS = 15_000;
    // At most this many emails per check, so one huge burst cannot keep the server (and the AI) busy for long.
    private static final int MAX_PER_CHECK = 50;

    /**
     * Logs in, reads nothing, and returns the current position: only emails that arrive after connecting are read
     * later, so connecting never works through years of old mail.
     */
    public Position connect(String host, int port, boolean ssl, String username, String password) {
        try (Store store = open(host, port, ssl, username, password);
             Folder inbox = store.getFolder("INBOX")) {
            inbox.open(Folder.READ_ONLY);
            UIDFolder uids = (UIDFolder) inbox;
            return new Position(uids.getUIDValidity(), newestUid(inbox));
        } catch (MessagingException e) {
            throw unavailable(e);
        }
    }

    /** Passes every email newer than the mailbox's position to the handler, oldest first. Returns the new position. */
    public Position readNewer(Mailbox mailbox, Handler handler, ProgressListener progress) {
        try (Store store = open(mailbox.host(), mailbox.port(), mailbox.ssl(), mailbox.username(), mailbox.password());
             Folder inbox = store.getFolder("INBOX")) {
            inbox.open(Folder.READ_ONLY);
            UIDFolder uids = (UIDFolder) inbox;
            long validity = uids.getUIDValidity();
            if (validity != mailbox.position().uidValidity()) {
                // The server renumbered the mailbox; old UIDs mean nothing now. Start again from the newest email.
                Position restart = new Position(validity, newestUid(inbox));
                progress.done(restart);
                return restart;
            }
            Position position = mailbox.position();
            int handled = 0;
            // "lastUid+1 to the end". IMAP always returns at least the newest email, even an older one, so check the UID.
            for (Message message : uids.getMessagesByUID(position.lastUid() + 1, UIDFolder.LASTUID)) {
                long uid = uids.getUID(message);
                if (uid <= position.lastUid()) {
                    continue;
                }
                if (handled >= MAX_PER_CHECK) {
                    break;
                }
                boolean done;
                try {
                    done = handler.handle(toIncoming(message));
                } catch (Exception e) {
                    // Logged without content: emails stay out of the server log. Skipped, so it cannot block the rest.
                    LOGGER.log(Level.WARNING, "Could not process an email; skipping it", e);
                    done = true;
                }
                if (!done) {
                    break;
                }
                position = new Position(validity, uid);
                progress.done(position);
                handled++;
            }
            return position;
        } catch (MailUnavailableException e) {
            throw e;
        } catch (MessagingException e) {
            throw unavailable(e);
        } catch (Exception e) {
            // Saving the position failed (database). Logged without email content.
            LOGGER.log(Level.WARNING, "Email sync: reading a mailbox failed", e);
            throw new MailUnavailableException("Reading the mailbox failed. Please try again.", false, e);
        }
    }

    private Store open(String host, int port, boolean ssl, String username, String password) throws MessagingException {
        String protocol = ssl ? "imaps" : "imap";
        Properties props = new Properties();
        props.put("mail." + protocol + ".connectiontimeout", String.valueOf(TIMEOUT_MILLIS));
        props.put("mail." + protocol + ".timeout", String.valueOf(TIMEOUT_MILLIS));
        // Fetch with BODY.PEEK: reading an email must not mark it read in the user's mail app. (Read-only mode
        // alone is not enough: some servers still set the flag.)
        props.put("mail." + protocol + ".peek", "true");
        if (ssl) {
            // Check that the certificate belongs to this server, so nobody in between can read the password.
            props.put("mail.imaps.ssl.checkserveridentity", "true");
        }
        Store store = Session.getInstance(props).getStore(protocol);
        store.connect(host, port, username, password);
        return store;
    }

    private static long newestUid(Folder inbox) throws MessagingException {
        UIDFolder uids = (UIDFolder) inbox;
        long next = uids.getUIDNext();
        if (next > 0) {
            return next - 1;
        }
        int count = inbox.getMessageCount();
        return count == 0 ? 0 : uids.getUID(inbox.getMessage(count));
    }

    private static MailUnavailableException unavailable(MessagingException e) {
        if (e instanceof AuthenticationFailedException) {
            return new MailUnavailableException(
                "The mail server did not accept this email address and password. For Gmail, use an app password.",
                true, e);
        }
        return new MailUnavailableException("Could not reach the mail server. Check the server name and port.",
            false, e);
    }

    private IncomingEmail toIncoming(Message message) throws MessagingException, IOException {
        String messageId = message instanceof MimeMessage mime ? mime.getMessageID() : null;
        String subject = message.getSubject() == null ? "" : message.getSubject();
        String text = textOf(message);
        if (messageId == null || messageId.isBlank()) {
            // Without a Message-ID header, the content stands in for it, so the same email still counts once.
            messageId = "no-id-" + TokenUtil.hash(subject + "\n" + text);
        }
        return new IncomingEmail(messageId, subject, text);
    }

    // The readable text of an email: plain text when the email has it, else its HTML without tags. A forwarded email
    // attached as a whole (message/rfc822) is read too.
    static String textOf(Part part) throws MessagingException, IOException {
        if (part.isMimeType("text/plain")) {
            return String.valueOf(part.getContent());
        }
        if (part.isMimeType("text/html")) {
            return MailTextUtil.htmlToText(String.valueOf(part.getContent()));
        }
        if (part.isMimeType("message/rfc822")) {
            return textOf((Part) part.getContent());
        }
        if (part.isMimeType("multipart/*")) {
            Multipart multipart = (Multipart) part.getContent();
            // multipart/alternative holds the same text twice (plain and HTML): take the plain one.
            if (part.isMimeType("multipart/alternative")) {
                for (int i = 0; i < multipart.getCount(); i++) {
                    if (multipart.getBodyPart(i).isMimeType("text/plain")) {
                        return textOf(multipart.getBodyPart(i));
                    }
                }
            }
            StringBuilder text = new StringBuilder();
            for (int i = 0; i < multipart.getCount(); i++) {
                Part child = multipart.getBodyPart(i);
                // Attachments (PDFs, images) are skipped; only text the user can read in the email counts.
                if (!Part.ATTACHMENT.equalsIgnoreCase(child.getDisposition()) || child.isMimeType("message/rfc822")) {
                    text.append(textOf(child)).append("\n");
                }
            }
            return text.toString().trim();
        }
        return "";
    }
}
