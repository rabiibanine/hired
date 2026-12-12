-- Adds the calendar subscription to a database created before the calendar feed (feat/calendar-feed), without
-- losing data. New databases do not need this: hired.sql already has the column.
-- Run once: docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" hired' < database/migrations/004_calendar_feed.sql

USE hired;

ALTER TABLE users
    ADD COLUMN calendar_token_hash CHAR(64) NULL AFTER job_interests,
    ADD UNIQUE KEY uk_users_calendar_token_hash (calendar_token_hash);
