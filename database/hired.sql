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
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_email (email)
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
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    -- Every query filters on user_id, so it needs an index (the FK creates one).
    CONSTRAINT fk_job_applications_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;
