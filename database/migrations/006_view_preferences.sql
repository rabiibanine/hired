-- Adds the saved view preferences (applications board or list, Upcoming list or calendar) to a database created
-- before them (feat/layout-preferences), without losing data. New databases do not need this: hired.sql has them.
-- Run once: docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" hired' < database/migrations/006_view_preferences.sql

USE hired;

ALTER TABLE users
    ADD COLUMN applications_view ENUM('BOARD', 'LIST') NOT NULL DEFAULT 'BOARD' AFTER job_interests,
    ADD COLUMN upcoming_view ENUM('LIST', 'CALENDAR') NOT NULL DEFAULT 'LIST' AFTER applications_view;
