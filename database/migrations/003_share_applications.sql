-- Adds the Discover opt-in and job interests to a database created before the Discover feed (feat/discover-feed), without losing data.
-- New databases do not need this: hired.sql already has the column.
-- Run once: docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" hired' < database/migrations/003_share_applications.sql

USE hired;

ALTER TABLE users
    ADD COLUMN share_applications BOOLEAN NOT NULL DEFAULT FALSE AFTER password_hash,
    ADD COLUMN job_interests VARCHAR(600) NULL AFTER share_applications;
