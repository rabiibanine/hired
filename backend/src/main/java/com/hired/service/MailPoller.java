package com.hired.service;

import jakarta.annotation.PreDestroy;
import jakarta.annotation.Resource;
import jakarta.enterprise.concurrent.ManagedScheduledExecutorService;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.context.Initialized;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * Checks every connected mailbox on its own, every MAIL_POLL_SECONDS (default 3600, once an hour), from the moment
 * the application starts.
 * Uses the server's managed scheduler (Jakarta Concurrency) rather than a thread of our own: WildFly runs the task
 * with the application's context (CDI, the datasource) and stops it when the application is undeployed.
 */
@ApplicationScoped
public class MailPoller {

    private static final Logger LOGGER = Logger.getLogger(MailPoller.class.getName());
    private static final long DEFAULT_SECONDS = 3600;
    // The first check waits a little, so the server finishes starting first.
    private static final long FIRST_DELAY_SECONDS = 15;

    @Resource
    private ManagedScheduledExecutorService scheduler;

    @Inject
    private InboxService inboxService;

    private ScheduledFuture<?> task;
    // Only log when checking goes from working to failing (or back), not at every check.
    private volatile boolean lastFailed;

    /** CDI calls this once, when the application has started. */
    void start(@Observes @Initialized(ApplicationScoped.class) Object event) {
        if (!MailboxService.isConfigured()) {
            LOGGER.info("Email sync is off: MAIL_ENCRYPTION_KEY is missing or not a Base64 32-byte key");
            return;
        }
        long seconds = pollSeconds(System.getenv("MAIL_POLL_SECONDS"));
        task = scheduler.scheduleWithFixedDelay(this::checkQuietly, FIRST_DELAY_SECONDS, seconds, TimeUnit.SECONDS);
        LOGGER.info("Email sync: checking connected mailboxes every " + seconds + " seconds");
    }

    @PreDestroy
    void stop() {
        if (task != null) {
            task.cancel(false);
        }
    }

    // A scheduled task that throws is never run again, so every problem is caught here.
    private void checkQuietly() {
        try {
            inboxService.checkAll();
            if (lastFailed) {
                LOGGER.info("Email sync: checking mailboxes works again");
            }
            lastFailed = false;
        } catch (Exception e) {
            if (!lastFailed) {
                LOGGER.log(Level.WARNING, "Email sync: checking mailboxes failed; retrying quietly", e);
            }
            lastFailed = true;
        }
    }

    // At least 60 seconds, so a typo in .env cannot make Hired hammer its users' mail servers (Gmail blocks that).
    static long pollSeconds(String value) {
        try {
            return Math.max(60, Long.parseLong(value.trim()));
        } catch (NullPointerException | NumberFormatException e) {
            return DEFAULT_SECONDS;
        }
    }
}
