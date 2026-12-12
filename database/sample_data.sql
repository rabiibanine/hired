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

-- Other users, so the demo account's Discover page has something to show. They use the same local demo
-- password as the demo account. Four share their applications; Casey does not, so Casey's rows never count.
-- What the demo account should see on Discover, and why:
--   shown:  Stark Industries (3 users), Massive Dynamic (2), Wayne Enterprises (2), Cyberdyne Systems (2),
--           Soylent (2, but no title words in common with the demo account, so it ranks last)
--   hidden: Pied Piper (only one sharing user; Casey does not share), Acme Senior Backend Engineer (the demo
--           account already tracks Acme), Massive Dynamic Java Backend Developer (older than 60 days)
INSERT INTO users (email, full_name, password_hash, share_applications) VALUES
    ('alex@hired.test', 'Alex Morgan',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=', TRUE),
    ('sam@hired.test', 'Sam Rivera',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=', TRUE),
    ('jordan@hired.test', 'Jordan Lee',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=', TRUE),
    ('taylor@hired.test', 'Taylor Kim',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=', TRUE),
    ('casey@hired.test', 'Casey Brooks',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=', FALSE);

INSERT INTO job_applications (user_id, company, position, job_url, status, applied_date)
SELECT u.id, j.company, j.position, j.job_url, j.status, CURDATE() - INTERVAL j.days_ago DAY
FROM users u
JOIN (
    SELECT 'alex@hired.test' AS email, 'Stark Industries' AS company, 'Junior Java Developer' AS position,
           'https://stark.example/jobs/java-junior' AS job_url, 'INTERVIEW' AS status, 12 AS days_ago
    UNION ALL SELECT 'sam@hired.test', 'Stark Industries', 'Junior Java Developer',
           'https://stark.example/jobs/java-junior', 'INTERVIEW', 9
    UNION ALL SELECT 'jordan@hired.test', 'Stark Industries', 'Junior Java Developer', NULL, 'APPLIED', 3
    UNION ALL SELECT 'alex@hired.test', 'Wayne Enterprises', 'Backend Developer Intern',
           'https://wayne.example/careers/backend-intern', 'APPLIED', 20
    UNION ALL SELECT 'taylor@hired.test', 'Wayne Enterprises', 'Backend Developer Intern',
           'https://wayne.example/careers/backend-intern', 'REJECTED', 25
    UNION ALL SELECT 'sam@hired.test', 'Soylent', 'Data Analyst', 'https://soylent.example/jobs/analyst', 'APPLIED', 15
    UNION ALL SELECT 'taylor@hired.test', 'Soylent', 'Data Analyst', 'https://soylent.example/jobs/analyst', 'INTERVIEW', 18
    UNION ALL SELECT 'jordan@hired.test', 'Cyberdyne Systems', 'Frontend Developer',
           'https://cyberdyne.example/jobs/frontend', 'REJECTED', 50
    UNION ALL SELECT 'sam@hired.test', 'Cyberdyne Systems', 'Frontend Developer',
           'https://cyberdyne.example/jobs/frontend', 'APPLIED', 45
    UNION ALL SELECT 'taylor@hired.test', 'Pied Piper', 'Software Engineer', 'https://piedpiper.example/jobs/swe', 'APPLIED', 5
    UNION ALL SELECT 'casey@hired.test', 'Pied Piper', 'Software Engineer', 'https://piedpiper.example/jobs/swe', 'APPLIED', 6
    UNION ALL SELECT 'alex@hired.test', 'Acme', 'Senior Backend Engineer', NULL, 'INTERVIEW', 14
    UNION ALL SELECT 'jordan@hired.test', 'Acme', 'Senior Backend Engineer', NULL, 'APPLIED', 8
    UNION ALL SELECT 'alex@hired.test', 'Massive Dynamic', 'Java Backend Developer', NULL, 'OFFER', 90
    UNION ALL SELECT 'jordan@hired.test', 'Massive Dynamic', 'Java Backend Developer', NULL, 'INTERVIEW', 85
    UNION ALL SELECT 'taylor@hired.test', 'Massive Dynamic', 'Junior Software Engineer',
           'https://massive.example/jobs/junior-swe', 'APPLIED', 4
    UNION ALL SELECT 'sam@hired.test', 'Massive Dynamic', 'Junior Software Engineer',
           'https://massive.example/jobs/junior-swe', 'APPLIED', 2
) j ON j.email = u.email;

-- Their status history: every application starts as Applied on its applied date; the later steps below give
-- Discover each company's answer rate and typical days to an answer.
INSERT INTO application_events (application_id, status, changed_at)
SELECT a.id, 'APPLIED', TIMESTAMP(a.applied_date, '09:00:00')
FROM job_applications a
JOIN users u ON u.id = a.user_id
WHERE u.email <> 'demo@hired.test';

INSERT INTO application_events (application_id, status, changed_at)
SELECT a.id, e.status, TIMESTAMP(CURDATE() - INTERVAL e.days_ago DAY, '09:00:00')
FROM job_applications a
JOIN users u ON u.id = a.user_id
JOIN (
    SELECT 'alex@hired.test' AS email, 'Stark Industries' AS company, 'INTERVIEW' AS status, 7 AS days_ago
    UNION ALL SELECT 'sam@hired.test', 'Stark Industries', 'INTERVIEW', 4
    UNION ALL SELECT 'taylor@hired.test', 'Wayne Enterprises', 'REJECTED', 2
    UNION ALL SELECT 'taylor@hired.test', 'Soylent', 'INTERVIEW', 10
    UNION ALL SELECT 'jordan@hired.test', 'Cyberdyne Systems', 'REJECTED', 40
    UNION ALL SELECT 'alex@hired.test', 'Acme', 'INTERVIEW', 9
    UNION ALL SELECT 'alex@hired.test', 'Massive Dynamic', 'INTERVIEW', 80
    UNION ALL SELECT 'alex@hired.test', 'Massive Dynamic', 'OFFER', 70
    UNION ALL SELECT 'jordan@hired.test', 'Massive Dynamic', 'INTERVIEW', 78
) e ON e.email = u.email AND e.company = a.company;
