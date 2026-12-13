-- Adds email sync to a database created before it (feat/email-sync), without losing data.
-- New databases do not need this: hired.sql already has the tables.
-- Run once: docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" hired' < database/migrations/005_email_sync.sql

USE hired;

-- Email sync: the mailbox a user connected (at most one). Hired logs in to it over IMAP on its own, so it must keep
-- the password: encrypted with AES-256-GCM (key MAIL_ENCRYPTION_KEY in .env, never in the database), so a copy of
-- the database alone cannot open anyone's mail. last_uid: the IMAP UID of the newest email already looked at (only
-- newer ones are read); uid_validity: the mailbox's UIDVALIDITY, which changes when its UIDs are renumbered.
CREATE TABLE mail_accounts (
    user_id            BIGINT        NOT NULL,
    imap_host          VARCHAR(255)  NOT NULL,
    imap_port          INT           NOT NULL,
    use_ssl            BOOLEAN       NOT NULL,
    username           VARCHAR(255)  NOT NULL,
    password_encrypted VARCHAR(1024) NOT NULL,
    uid_validity       BIGINT        NOT NULL,
    last_uid           BIGINT        NOT NULL,
    connected_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_checked_at    TIMESTAMP     NULL,
    -- Shown in Account settings when the last check failed (for example a revoked app password); NULL = fine.
    last_error         VARCHAR(255)  NULL,
    PRIMARY KEY (user_id),
    CONSTRAINT fk_mail_accounts_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- Email sync: one row per email from a connected mailbox that mentions a company the user tracks (other emails are
-- never stored or sent to the AI). Only the subject and the AI's suggestion are kept, never the email body.
-- (user_id, message_id) is unique, so an email is never processed twice. state: PENDING (waiting for the user),
-- APPLIED, DISMISSED, or IGNORED (nothing to change: not about an application, or no new information).
CREATE TABLE inbox_emails (
    id                       BIGINT       NOT NULL AUTO_INCREMENT,
    user_id                  BIGINT       NOT NULL,
    message_id               VARCHAR(255) NOT NULL,
    subject                  VARCHAR(255) NULL,
    received_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    application_id           BIGINT       NULL,
    suggested_status         ENUM ('APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED') NULL,
    suggested_interview_at   DATETIME     NULL,
    suggested_follow_up_date DATE         NULL,
    reason                   VARCHAR(500) NULL,
    state                    ENUM ('PENDING', 'APPLIED', 'DISMISSED', 'IGNORED') NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_inbox_emails_user_message (user_id, message_id),
    CONSTRAINT fk_inbox_emails_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    -- A suggestion for a deleted application is meaningless, so it goes with it.
    CONSTRAINT fk_inbox_emails_application
        FOREIGN KEY (application_id) REFERENCES job_applications (id) ON DELETE CASCADE
) ENGINE = InnoDB;
