-- Hired: demo data. Run after hired.sql.
-- Demo login: demo@hired.test / demo1234 (local demo account only, not a real credential).
-- The hash is PBKDF2-HMAC-SHA256, 600,000 iterations, standard Base64, as PasswordUtil must produce.

USE hired;

INSERT INTO users (email, full_name, password_hash) VALUES
    ('demo@hired.test', 'Demo User',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=');

-- Look the id up by email, so the script does not depend on AUTO_INCREMENT values.
SET @demo_user_id = (SELECT id FROM users WHERE email = 'demo@hired.test');

-- Dates are relative to the day the database is created, so the dashboard's "Needs attention"
-- section always has something to show: an interview in 3 days (Acme), a follow-up due today
-- (Globex) and an application with no reply for 20 days (Initech).
INSERT INTO job_applications
    (user_id, company, position, job_url, status, applied_date, interview_at, follow_up_date, notes) VALUES
    (@demo_user_id, 'Acme', 'Junior Backend Developer', 'https://acme.example/jobs/123',
     'INTERVIEW', CURDATE() - INTERVAL 10 DAY, TIMESTAMP(CURDATE() + INTERVAL 3 DAY, '10:00:00'), NULL,
     'Referral from a classmate'),
    (@demo_user_id, 'Globex', 'Java Developer Intern', 'https://globex.example/careers/42',
     'APPLIED', CURDATE() - INTERVAL 6 DAY, NULL, CURDATE(), NULL),
    (@demo_user_id, 'Initech', 'Full Stack Developer', NULL,
     'APPLIED', CURDATE() - INTERVAL 20 DAY, NULL, NULL, 'Applied through the university job fair'),
    (@demo_user_id, 'Umbrella Labs', 'Software Engineer Trainee', 'https://umbrella.example/jobs/7',
     'OFFER', CURDATE() - INTERVAL 25 DAY, NULL, NULL, 'Offer received, answer due next week'),
    (@demo_user_id, 'Hooli', 'Frontend Developer', 'https://hooli.example/jobs/frontend',
     'REJECTED', CURDATE() - INTERVAL 30 DAY, NULL, NULL, NULL);

-- Status history for the demo applications, so the timeline and Insights have real data.
INSERT INTO application_events (application_id, status, changed_at)
SELECT a.id, e.status, TIMESTAMP(CURDATE() - INTERVAL e.days_ago DAY, '09:00:00')
FROM job_applications a
JOIN (
    SELECT 'Acme' AS company, 'APPLIED' AS status, 10 AS days_ago
    UNION ALL SELECT 'Acme', 'INTERVIEW', 4
    UNION ALL SELECT 'Globex', 'APPLIED', 6
    UNION ALL SELECT 'Initech', 'APPLIED', 20
    UNION ALL SELECT 'Umbrella Labs', 'APPLIED', 25
    UNION ALL SELECT 'Umbrella Labs', 'INTERVIEW', 18
    UNION ALL SELECT 'Umbrella Labs', 'OFFER', 5
    UNION ALL SELECT 'Hooli', 'APPLIED', 30
    UNION ALL SELECT 'Hooli', 'REJECTED', 22
) e ON e.company = a.company
WHERE a.user_id = @demo_user_id;
