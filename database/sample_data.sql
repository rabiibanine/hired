-- Hired: demo data. Run after hired.sql.
--
-- Test accounts. All use the password demo1234 (local demo accounts only, not real credentials):
--   rabii@hired.test    Rabii Banine           the main demo account: 20 applications, profile picture, interests
--                                              Software engineering and Data. Use this one to present.
--   akram@hired.test    Akram Asklou           Software engineering, shares on Discover
--   taha@hired.test     Mohammed Taha Slimani  Cybersecurity researcher, shares on Discover
--   ayman@hired.test    Ayman Machkour         Cybersecurity tester, shares on Discover
--   salma@hired.test    Salma Idrissi          Data, shares on Discover
--   youssef@hired.test  Youssef Alaoui         Frontend, does NOT share (his rows never count on Discover)
-- The test mail server has a mailbox rabii@hired.test (password demo1234) for the email sync demo.
-- The hash is PBKDF2-HMAC-SHA256, 600,000 iterations, standard Base64, as PasswordUtil must produce.
-- Companies are real employers in Morocco and abroad, but every application, link and note here is made up
-- (the links use the reserved .example domain, so they lead nowhere).

USE hired;

INSERT INTO users (email, full_name, password_hash, share_applications, job_interests, avatar_url) VALUES
    ('rabii@hired.test', 'Rabii Banine',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=',
     FALSE, 'Software engineering,Data', '/theoriginalpizzacat.jpg'),
    ('akram@hired.test', 'Akram Asklou',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=',
     TRUE, 'Software engineering', NULL),
    ('taha@hired.test', 'Mohammed Taha Slimani',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=',
     TRUE, 'Cybersecurity,Security research', NULL),
    ('ayman@hired.test', 'Ayman Machkour',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=',
     TRUE, 'Cybersecurity,Penetration testing', NULL),
    ('salma@hired.test', 'Salma Idrissi',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=',
     TRUE, 'Data,Python', NULL),
    ('youssef@hired.test', 'Youssef Alaoui',
     'pbkdf2_sha256$600000$pTTkBOjkrEv6LmcP0a41Ew==$k/ihhSYHko3XzDF+tZZQ7yiNI6ul7cc1+YtC4j9hBlI=',
     FALSE, 'Frontend,JavaScript', NULL);

-- Look the id up by email, so the script does not depend on AUTO_INCREMENT values.
SET @demo_user_id = (SELECT id FROM users WHERE email = 'rabii@hired.test');

-- Dates are relative to the day the database is created, so the demo always looks current, whatever day it runs.
-- Every case the app handles has an example (an interview "today" is left out: it would pass during the demo day):
--   Needs attention: interviews that passed without an update, so Hired asks how they went (Attijariwafa bank 2 days
--     ago, Yassir yesterday); interviews tomorrow (inwi), in 3 days (Capgemini) and in 6 days (Orange Business); a
--     follow-up due today (Jumia) and one 3 days overdue (Bank of Africa); no reply for 14+ days (Maroc Telecom,
--     Intelcia, Sopra Banking Software).
--   Not on it: an interview in 12 days (CIH Bank, Upcoming only), a follow-up in 5 days (Glovo), an interview with no
--     date yet (Chari), a fresh application (Oracle), and finished ones: an offer (OCP Group), rejections before and
--     after an interview (Royal Air Maroc, Dell Technologies, CGI).
--   Archived: a declined offer (Accenture) and an old rejection (Atos), still counted in Insights.
-- Applied dates spread over 9 weeks, so the Insights chart and headline have data.
INSERT INTO job_applications
    (user_id, company, position, job_url, status, applied_date, interview_at, follow_up_date, archived_at, notes)
VALUES
    (@demo_user_id, 'Capgemini', 'Junior Backend Developer', 'https://capgemini.example/jobs/backend-junior',
     'INTERVIEW', CURDATE() - INTERVAL 10 DAY, TIMESTAMP(CURDATE() + INTERVAL 3 DAY, '10:00:00'), NULL, NULL, 'Referral from a classmate. Casanearshore office, hybrid'),
    (@demo_user_id, 'inwi', 'Software Engineer', 'https://inwi.example/careers/software-engineer',
     'INTERVIEW', CURDATE() - INTERVAL 9 DAY, TIMESTAMP(CURDATE() + INTERVAL 1 DAY, '09:30:00'), NULL, NULL, 'Technical interview: review SQL joins and REST'),
    (@demo_user_id, 'Orange Business', 'Cloud Engineer Intern', 'https://orange-business.example/jobs/cloud-intern',
     'INTERVIEW', CURDATE() - INTERVAL 14 DAY, TIMESTAMP(CURDATE() + INTERVAL 6 DAY, '13:00:00'), NULL, NULL, NULL),
    (@demo_user_id, 'CIH Bank', 'Data Engineer', 'https://cihbank.example/jobs/data-engineer',
     'INTERVIEW', CURDATE() - INTERVAL 18 DAY, TIMESTAMP(CURDATE() + INTERVAL 12 DAY, '10:00:00'), NULL, NULL, 'Second round, on site in Casablanca'),
    (@demo_user_id, 'Chari', 'Junior Software Engineer', NULL,
     'INTERVIEW', CURDATE() - INTERVAL 8 DAY, NULL, NULL, NULL, 'Recruiter called, waiting for an interview date'),
    (@demo_user_id, 'Attijariwafa bank', 'Junior Java Developer', 'https://attijariwafabank.example/jobs/java',
     'INTERVIEW', CURDATE() - INTERVAL 16 DAY, TIMESTAMP(CURDATE() - INTERVAL 2 DAY, '11:00:00'), NULL, NULL, 'Video call with the team lead'),
    (@demo_user_id, 'Yassir', 'Backend Engineer Intern', 'https://yassir.example/careers/backend',
     'INTERVIEW', CURDATE() - INTERVAL 12 DAY, TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '15:30:00'), NULL, NULL, NULL),
    (@demo_user_id, 'Jumia', 'Software Engineer Intern', 'https://jumia.example/careers/swe-intern',
     'APPLIED', CURDATE() - INTERVAL 6 DAY, NULL, CURDATE(), NULL, NULL),
    (@demo_user_id, 'Bank of Africa', 'Java Backend Developer', 'https://bankofafrica.example/jobs/backend',
     'APPLIED', CURDATE() - INTERVAL 11 DAY, NULL, CURDATE() - INTERVAL 3 DAY, NULL, 'Ask the recruiter about the timeline'),
    (@demo_user_id, 'Glovo', 'Data Engineering Intern', 'https://glovo.example/jobs/data-intern',
     'APPLIED', CURDATE() - INTERVAL 1 DAY, NULL, CURDATE() + INTERVAL 5 DAY, NULL, 'Remote-friendly, team based in Barcelona'),
    (@demo_user_id, 'Oracle', 'Software Engineer', 'https://oracle.example/jobs/swe-casablanca',
     'APPLIED', CURDATE() - INTERVAL 3 DAY, NULL, NULL, NULL, NULL),
    (@demo_user_id, 'Intelcia', 'Full Stack Developer', NULL,
     'APPLIED', CURDATE() - INTERVAL 20 DAY, NULL, NULL, NULL, 'Applied through the university job fair'),
    (@demo_user_id, 'Maroc Telecom', 'Junior Web Developer', 'https://iam.example/jobs/web',
     'APPLIED', CURDATE() - INTERVAL 17 DAY, NULL, NULL, NULL, NULL),
    (@demo_user_id, 'Sopra Banking Software', 'Junior Developer', 'https://sopra.example/careers/junior',
     'APPLIED', CURDATE() - INTERVAL 45 DAY, NULL, NULL, NULL, 'Rabat office'),
    (@demo_user_id, 'OCP Group', 'Data Engineer Trainee', 'https://ocpgroup.example/jobs/data-trainee',
     'OFFER', CURDATE() - INTERVAL 25 DAY, TIMESTAMP(CURDATE() - INTERVAL 11 DAY, '14:00:00'), NULL, NULL, 'Offer received, answer due next week. Based in Benguerir'),
    (@demo_user_id, 'Dell Technologies', 'Frontend Developer', 'https://dell.example/jobs/frontend',
     'REJECTED', CURDATE() - INTERVAL 30 DAY, NULL, NULL, NULL, NULL),
    (@demo_user_id, 'Royal Air Maroc', 'Data Analyst Intern', 'https://royalairmaroc.example/jobs/data',
     'REJECTED', CURDATE() - INTERVAL 21 DAY, NULL, NULL, NULL, NULL),
    (@demo_user_id, 'CGI', 'DevOps Intern', 'https://cgi.example/jobs/devops',
     'REJECTED', CURDATE() - INTERVAL 35 DAY, TIMESTAMP(CURDATE() - INTERVAL 24 DAY, '10:30:00'), NULL, NULL, 'Feedback: get more hands-on Docker experience'),
    (@demo_user_id, 'Accenture', 'Java Developer', 'https://accenture.example/jobs/java',
     'OFFER', CURDATE() - INTERVAL 40 DAY, TIMESTAMP(CURDATE() - INTERVAL 30 DAY, '16:00:00'), NULL, TIMESTAMP(CURDATE() - INTERVAL 18 DAY, '18:00:00'), 'Declined: the salary was too low'),
    (@demo_user_id, 'Atos', 'Web Developer', NULL,
     'REJECTED', CURDATE() - INTERVAL 60 DAY, NULL, NULL, TIMESTAMP(CURDATE() - INTERVAL 40 DAY, '18:00:00'), NULL);

-- Status history for the main account, so the timelines, the funnel and the answer times have real data.
INSERT INTO application_events (application_id, status, changed_at)
SELECT a.id, e.status, TIMESTAMP(CURDATE() - INTERVAL e.days_ago DAY, '09:00:00')
FROM job_applications a
JOIN (
    SELECT 'Capgemini' AS company, 'APPLIED' AS status, 10 AS days_ago
    UNION ALL SELECT 'Capgemini', 'INTERVIEW', 4
    UNION ALL SELECT 'inwi', 'APPLIED', 9
    UNION ALL SELECT 'inwi', 'INTERVIEW', 3
    UNION ALL SELECT 'Orange Business', 'APPLIED', 14
    UNION ALL SELECT 'Orange Business', 'INTERVIEW', 5
    UNION ALL SELECT 'CIH Bank', 'APPLIED', 18
    UNION ALL SELECT 'CIH Bank', 'INTERVIEW', 8
    UNION ALL SELECT 'Chari', 'APPLIED', 8
    UNION ALL SELECT 'Chari', 'INTERVIEW', 2
    UNION ALL SELECT 'Attijariwafa bank', 'APPLIED', 16
    UNION ALL SELECT 'Attijariwafa bank', 'INTERVIEW', 9
    UNION ALL SELECT 'Yassir', 'APPLIED', 12
    UNION ALL SELECT 'Yassir', 'INTERVIEW', 6
    UNION ALL SELECT 'Jumia', 'APPLIED', 6
    UNION ALL SELECT 'Bank of Africa', 'APPLIED', 11
    UNION ALL SELECT 'Glovo', 'APPLIED', 1
    UNION ALL SELECT 'Oracle', 'APPLIED', 3
    UNION ALL SELECT 'Intelcia', 'APPLIED', 20
    UNION ALL SELECT 'Maroc Telecom', 'APPLIED', 17
    UNION ALL SELECT 'Sopra Banking Software', 'APPLIED', 45
    UNION ALL SELECT 'OCP Group', 'APPLIED', 25
    UNION ALL SELECT 'OCP Group', 'INTERVIEW', 18
    UNION ALL SELECT 'OCP Group', 'OFFER', 5
    UNION ALL SELECT 'Dell Technologies', 'APPLIED', 30
    UNION ALL SELECT 'Dell Technologies', 'REJECTED', 22
    UNION ALL SELECT 'Royal Air Maroc', 'APPLIED', 21
    UNION ALL SELECT 'Royal Air Maroc', 'REJECTED', 19
    UNION ALL SELECT 'CGI', 'APPLIED', 35
    UNION ALL SELECT 'CGI', 'INTERVIEW', 27
    UNION ALL SELECT 'CGI', 'REJECTED', 20
    UNION ALL SELECT 'Accenture', 'APPLIED', 40
    UNION ALL SELECT 'Accenture', 'INTERVIEW', 33
    UNION ALL SELECT 'Accenture', 'OFFER', 26
    UNION ALL SELECT 'Atos', 'APPLIED', 60
    UNION ALL SELECT 'Atos', 'REJECTED', 45
) e ON e.company = a.company
WHERE a.user_id = @demo_user_id;

-- The other accounts' applications. They give each account something to look at when logging in, and fill the
-- Discover feeds. What the main account sees on Discover, and why:
--   shown:  Deloitte (4 users; Ayman's link is a look-alike that sorts last, the link 2 users share wins), Inetum
--           (2, but each saved a different link, so it shows no link), Avito Junior Software Engineer (2),
--           Ora Technologies (2), Sofrecom (2), SQLI (2), and the cybersecurity jobs DataProtect, EY, PwC,
--           Orange Cyberdefense and Thales (2 each, few title words in common with the main account, so they rank low)
--   hidden: HPS (only one sharing user; Youssef does not share), Leyton (Youssef only), Capgemini Senior Backend
--           Engineer (the main account already tracks Capgemini), Avito Java Backend Developer (older than 60 days)
-- Taha and Ayman see the cybersecurity jobs the others track, so their feeds fit their interests too.
INSERT INTO job_applications (user_id, company, position, job_url, status, applied_date)
SELECT u.id, j.company, j.position, j.job_url, j.status, CURDATE() - INTERVAL j.days_ago DAY
FROM users u
JOIN (
    SELECT 'akram@hired.test' AS email, 'Deloitte' AS company, 'Junior Java Developer' AS position,
           'https://deloitte.example/jobs/java-junior' AS job_url, 'INTERVIEW' AS status, 12 AS days_ago
    UNION ALL SELECT 'salma@hired.test', 'Deloitte', 'Junior Java Developer', 'https://deloitte.example/jobs/java-junior', 'INTERVIEW', 9
    UNION ALL SELECT 'taha@hired.test', 'Deloitte', 'Junior Java Developer', NULL, 'APPLIED', 3
    UNION ALL SELECT 'ayman@hired.test', 'Deloitte', 'Junior Java Developer', 'https://www.deloitte-jobs.example/login', 'APPLIED', 1
    UNION ALL SELECT 'akram@hired.test', 'Inetum', 'Java Software Engineer', 'https://inetum.example/jobs/java', 'APPLIED', 7
    UNION ALL SELECT 'salma@hired.test', 'Inetum', 'Java Software Engineer', 'https://inetum-jobs.example/apply', 'APPLIED', 5
    UNION ALL SELECT 'akram@hired.test', 'Ora Technologies', 'Backend Developer Intern', 'https://oratech.example/careers/backend-intern', 'APPLIED', 20
    UNION ALL SELECT 'salma@hired.test', 'Ora Technologies', 'Backend Developer Intern', 'https://oratech.example/careers/backend-intern', 'REJECTED', 25
    UNION ALL SELECT 'salma@hired.test', 'DataProtect', 'Cybersecurity SOC Analyst', 'https://dataprotect.example/jobs/soc', 'APPLIED', 7
    UNION ALL SELECT 'ayman@hired.test', 'DataProtect', 'Cybersecurity SOC Analyst', 'https://dataprotect.example/jobs/soc', 'INTERVIEW', 10
    UNION ALL SELECT 'taha@hired.test', 'Orange Cyberdefense', 'Security Researcher', 'https://orangecyberdefense.example/jobs/research', 'INTERVIEW', 11
    UNION ALL SELECT 'akram@hired.test', 'Orange Cyberdefense', 'Security Researcher', 'https://orangecyberdefense.example/jobs/research', 'APPLIED', 6
    UNION ALL SELECT 'taha@hired.test', 'Thales', 'Penetration Tester', 'https://thales.example/jobs/pentest', 'APPLIED', 15
    UNION ALL SELECT 'ayman@hired.test', 'Thales', 'Penetration Tester', 'https://thales.example/jobs/pentest', 'INTERVIEW', 18
    UNION ALL SELECT 'salma@hired.test', 'Sofrecom', 'Frontend Developer', 'https://sofrecom.example/jobs/frontend', 'REJECTED', 50
    UNION ALL SELECT 'akram@hired.test', 'Sofrecom', 'Frontend Developer', 'https://sofrecom.example/jobs/frontend', 'APPLIED', 45
    UNION ALL SELECT 'ayman@hired.test', 'HPS', 'Software Engineer', 'https://hps.example/jobs/swe', 'APPLIED', 5
    UNION ALL SELECT 'youssef@hired.test', 'HPS', 'Software Engineer', 'https://hps.example/jobs/swe', 'APPLIED', 6
    UNION ALL SELECT 'akram@hired.test', 'Capgemini', 'Senior Backend Engineer', NULL, 'INTERVIEW', 14
    UNION ALL SELECT 'taha@hired.test', 'Capgemini', 'Senior Backend Engineer', NULL, 'APPLIED', 8
    UNION ALL SELECT 'salma@hired.test', 'Avito', 'Java Backend Developer', NULL, 'OFFER', 90
    UNION ALL SELECT 'taha@hired.test', 'Avito', 'Java Backend Developer', NULL, 'INTERVIEW', 85
    UNION ALL SELECT 'ayman@hired.test', 'Avito', 'Junior Software Engineer', 'https://avito.example/jobs/junior-swe', 'APPLIED', 4
    UNION ALL SELECT 'salma@hired.test', 'Avito', 'Junior Software Engineer', 'https://avito.example/jobs/junior-swe', 'APPLIED', 2
    UNION ALL SELECT 'salma@hired.test', 'SQLI', 'Full Stack Developer', 'https://sqli.example/jobs/fullstack', 'APPLIED', 13
    UNION ALL SELECT 'ayman@hired.test', 'SQLI', 'Full Stack Developer', 'https://sqli.example/jobs/fullstack', 'INTERVIEW', 16
    UNION ALL SELECT 'ayman@hired.test', 'EY', 'Cybersecurity Analyst', 'https://ey.example/jobs/cyber-analyst', 'APPLIED', 9
    UNION ALL SELECT 'akram@hired.test', 'EY', 'Cybersecurity Analyst', 'https://ey.example/jobs/cyber-analyst', 'APPLIED', 4
    UNION ALL SELECT 'taha@hired.test', 'PwC', 'Security Engineer', 'https://pwc.example/jobs/security-engineer', 'INTERVIEW', 19
    UNION ALL SELECT 'salma@hired.test', 'PwC', 'Security Engineer', 'https://pwc.example/jobs/security-engineer', 'APPLIED', 12
    UNION ALL SELECT 'youssef@hired.test', 'Leyton', 'Frontend Developer', 'https://leyton.example/jobs/frontend', 'APPLIED', 9
) j ON j.email = u.email;

-- Their status history: every application starts as Applied on its applied date; the later steps below give
-- Discover each company's answer rate and typical days to an answer.
INSERT INTO application_events (application_id, status, changed_at)
SELECT a.id, 'APPLIED', TIMESTAMP(a.applied_date, '09:00:00')
FROM job_applications a
WHERE a.user_id <> @demo_user_id;

INSERT INTO application_events (application_id, status, changed_at)
SELECT a.id, e.status, TIMESTAMP(CURDATE() - INTERVAL e.days_ago DAY, '09:00:00')
FROM job_applications a
JOIN users u ON u.id = a.user_id
JOIN (
    SELECT 'akram@hired.test' AS email, 'Deloitte' AS company, 'Junior Java Developer' AS position, 'INTERVIEW' AS status, 7 AS days_ago
    UNION ALL SELECT 'salma@hired.test', 'Deloitte', 'Junior Java Developer', 'INTERVIEW', 4
    UNION ALL SELECT 'salma@hired.test', 'Ora Technologies', 'Backend Developer Intern', 'REJECTED', 2
    UNION ALL SELECT 'ayman@hired.test', 'DataProtect', 'Cybersecurity SOC Analyst', 'INTERVIEW', 4
    UNION ALL SELECT 'taha@hired.test', 'Orange Cyberdefense', 'Security Researcher', 'INTERVIEW', 5
    UNION ALL SELECT 'ayman@hired.test', 'Thales', 'Penetration Tester', 'INTERVIEW', 10
    UNION ALL SELECT 'salma@hired.test', 'Sofrecom', 'Frontend Developer', 'REJECTED', 40
    UNION ALL SELECT 'akram@hired.test', 'Capgemini', 'Senior Backend Engineer', 'INTERVIEW', 9
    UNION ALL SELECT 'salma@hired.test', 'Avito', 'Java Backend Developer', 'INTERVIEW', 80
    UNION ALL SELECT 'salma@hired.test', 'Avito', 'Java Backend Developer', 'OFFER', 70
    UNION ALL SELECT 'taha@hired.test', 'Avito', 'Java Backend Developer', 'INTERVIEW', 78
    UNION ALL SELECT 'ayman@hired.test', 'SQLI', 'Full Stack Developer', 'INTERVIEW', 8
    UNION ALL SELECT 'taha@hired.test', 'PwC', 'Security Engineer', 'INTERVIEW', 11
) e ON e.email = u.email AND e.company = a.company AND e.position = a.position;

-- created_at and updated_at as if each application had been added on its applied date and last changed at its last
-- status change (or when it was archived). Without this they would all be "now", and an interview that passed
-- would look already updated.
UPDATE job_applications a
SET a.created_at = TIMESTAMP(a.applied_date, '09:00:00'),
    a.updated_at = GREATEST(
        (SELECT MAX(e.changed_at) FROM application_events e WHERE e.application_id = a.id),
        COALESCE(a.archived_at, TIMESTAMP(a.applied_date, '09:00:00')));
