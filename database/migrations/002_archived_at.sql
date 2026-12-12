-- Adds archiving to a database created before 2026-12-13 (feat/sort-archive), without losing data.
-- New databases do not need this: hired.sql already has the column.
-- Run once: docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" hired' < database/migrations/002_archived_at.sql

USE hired;

ALTER TABLE job_applications ADD COLUMN archived_at TIMESTAMP NULL AFTER notes;
