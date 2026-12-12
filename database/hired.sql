-- Hired: database schema (source of truth).
-- Running it drops and recreates the database, so all existing data is lost.

DROP DATABASE IF EXISTS hired;
CREATE DATABASE hired CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hired;

CREATE TABLE users (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    email         VARCHAR(255) NOT NULL,
    full_name     VARCHAR(100) NOT NULL,
    -- Format: pbkdf2_sha256$<iterations>$<base64 salt>$<base64 hash>
    password_hash VARCHAR(255) NOT NULL,
    -- Opt-in for Discover: company, position and job link of this user's applications may be shown to others,
    -- anonymously and only once at least two users track the same job. Off by default.
    share_applications BOOLEAN NOT NULL DEFAULT FALSE,
    -- Kinds of jobs the user is looking for, asked after registration ("Backend, Java, Internship"); Discover
    -- matches job titles against them, so a new account gets a personal feed before tracking anything.
    -- Stored as one comma-separated list: at most 10 entries of up to 50 characters, checked by AuthService.
    job_interests VARCHAR(600) NULL,
    -- Calendar subscription: SHA-256 (hex) of the secret in the user's calendar feed URL; NULL = no feed.
    -- Only the hash is stored, like a password, so a copy of the database cannot be used to read calendars.
    calendar_token_hash CHAR(64) NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_email (email),
    UNIQUE KEY uk_users_calendar_token_hash (calendar_token_hash)
) ENGINE = InnoDB;

CREATE TABLE job_applications (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    user_id      BIGINT       NOT NULL,
    company      VARCHAR(150) NOT NULL,
    position     VARCHAR(150) NOT NULL,
    job_url      VARCHAR(500) NULL,
    status       ENUM ('APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED') NOT NULL DEFAULT 'APPLIED',
    applied_date DATE         NULL,
    -- Date and time of the next interview, as the user's own local time (no time zone).
    interview_at   DATETIME   NULL,
    follow_up_date DATE       NULL,
    notes        TEXT         NULL,
    -- Set when the user archives the application (hidden from the dashboard, kept in Insights); NULL = active.
    archived_at  TIMESTAMP    NULL,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    -- Every query filters on user_id, so it needs an index (the FK creates one).
    CONSTRAINT fk_job_applications_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- Status history: one row each time an application gets a status (when it is created and whenever the
-- status changes). Rows are written by the backend, in the same transaction as the application itself.
CREATE TABLE application_events (
    id             BIGINT    NOT NULL AUTO_INCREMENT,
    application_id BIGINT    NOT NULL,
    status         ENUM ('APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED') NOT NULL,
    changed_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    -- No user_id here: queries join job_applications and filter on its user_id.
    CONSTRAINT fk_application_events_application
        FOREIGN KEY (application_id) REFERENCES job_applications (id) ON DELETE CASCADE
) ENGINE = InnoDB;
