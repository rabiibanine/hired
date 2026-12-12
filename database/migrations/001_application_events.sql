-- Adds the status history table to a database created before 2026-12-13, without losing data.
-- New databases do not need this: hired.sql already has the table.
-- Run once: docker compose exec -T mysql sh -c 'mysql -u "$MYSQL_USER" -p"$MYSQL_PASSWORD" hired' < database/migrations/001_application_events.sql

USE hired;

CREATE TABLE IF NOT EXISTS application_events (
    id             BIGINT    NOT NULL AUTO_INCREMENT,
    application_id BIGINT    NOT NULL,
    status         ENUM ('APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED') NOT NULL,
    changed_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_application_events_application
        FOREIGN KEY (application_id) REFERENCES job_applications (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- The real history of existing applications is unknown, so each one gets the best guess:
-- "Applied" when it was created, and its current status when it was last updated.
INSERT INTO application_events (application_id, status, changed_at)
SELECT id, 'APPLIED', created_at FROM job_applications
WHERE id NOT IN (SELECT application_id FROM application_events);

INSERT INTO application_events (application_id, status, changed_at)
SELECT id, status, updated_at FROM job_applications
WHERE status <> 'APPLIED'
  AND id NOT IN (SELECT application_id FROM application_events WHERE status <> 'APPLIED');
