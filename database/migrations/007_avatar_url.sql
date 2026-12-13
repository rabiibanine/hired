-- Adds the optional profile picture to an existing database (new databases get it from hired.sql).
USE hired;

ALTER TABLE users
    ADD COLUMN avatar_url VARCHAR(255) NULL AFTER upcoming_view;
