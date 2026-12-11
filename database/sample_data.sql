-- Hired: demo data. Run after hired.sql.
-- Demo login: demo@hired.test / demo1234 (local demo account only, not a real credential).
-- The hash is PBKDF2-HMAC-SHA256, 600,000 iterations, standard Base64, as PasswordUtil must produce.

USE hired;

INSERT INTO users (email, full_name, password_hash) VALUES
    ('demo@hired.test', 'Demo User',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=');

-- Look the id up by email, so the script does not depend on AUTO_INCREMENT values.
SET @demo_user_id = (SELECT id FROM users WHERE email = 'demo@hired.test');

INSERT INTO job_applications (user_id, company, position, job_url, status, applied_date, notes) VALUES
    (@demo_user_id, 'Acme', 'Junior Backend Developer', 'https://acme.example/jobs/123',
     'INTERVIEW', '2026-12-01', 'Referral from a classmate'),
    (@demo_user_id, 'Globex', 'Java Developer Intern', 'https://globex.example/careers/42',
     'APPLIED', '2026-12-05', NULL),
    (@demo_user_id, 'Initech', 'Full Stack Developer', NULL,
     'APPLIED', '2026-12-08', 'Applied through the university job fair'),
    (@demo_user_id, 'Umbrella Labs', 'Software Engineer Trainee', 'https://umbrella.example/jobs/7',
     'OFFER', '2026-11-20', 'Offer received, answer due next week'),
    (@demo_user_id, 'Hooli', 'Frontend Developer', 'https://hooli.example/jobs/frontend',
     'REJECTED', '2026-11-15', NULL);
