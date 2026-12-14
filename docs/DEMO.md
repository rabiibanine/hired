# Demo script (about 5 minutes)

What to click, in order, and what to say. Present with `rabii@hired.test`; the other test accounts are listed in the
README and at the top of `database/sample_data.sql` (all with the password `demo1234`). The sample data is relative to the day the database is created, so it
looks the same on any demo day.

## Before the demo (10 minutes earlier)

1. Fresh data: `docker compose down -v`, then `docker compose up -d --build` (from the repo root). Wait until
   `docker compose logs wildfly` shows the deployment.
2. `cd frontend && npm run dev`, open http://localhost:5173 and log in once as `rabii@hired.test` / `demo1234`, so
   every page has loaded once. Log out again.
3. Check AI import works: on **Add application**, paste any job posting. If it fails, the AI key in `.env` is
   missing or its free quota is used up.
4. Connect the demo mailbox: **Account settings → Email sync →** **Hired test mail server (demo)**, `rabii@hired.test` / `demo1234`.
5. Have a job posting text ready to paste, and the command from step 7 ready in a terminal.
6. Browser at 100% zoom, a wide window (the side columns appear from 1280 px).

## The demo

| # | Time | Click | Say |
|---|------|-------|-----|
| 1 | 0:00 | Log in as `rabii@hired.test` | Accounts are session-based; passwords are hashed with PBKDF2. |
| 2 | 0:20 | **Applications** (board view) | Every application by status. The board or list choice is saved on the account. |
| 3 | 0:40 | Side column, **Needs attention** | What to do today: two interviews passed with no update, interviews this week, follow-ups due, and applications with no reply for two weeks. |
| 4 | 1:00 | **How did the interview go?** on Attijariwafa bank → **Got an offer** | Hired notices an interview has passed and asks for the result. One click updates the status and the timeline. |
| 5 | 1:30 | Back, **+** → **Add application**, paste the job posting | AI import fills the form from a posting or a screenshot. It only suggests; nothing is saved until I click Save. |
| 6 | 2:10 | Fill in an interview date, **Save**, then **Add to calendar** on the new application | The interview downloads as an .ics file for any calendar app. |
| 7 | 2:40 | Terminal: send the test email (command below), then **Check now** on the dashboard | Hired reads the connected mailbox every hour. The AI suggests a change; I choose Apply or Dismiss. The email itself is never stored. |
| 8 | 3:20 | **Upcoming**, switch to **Calendar** | The month at a glance. List or calendar is saved too. |
| 9 | 3:50 | **Insights** | Computed from the status history: the funnel, how fast companies answer, and who still has not replied. |
| 10 | 4:20 | **Discover** | Jobs other users track, anonymously, only from users who opted in, and only once 2 users track a job. Ranked by my applications and interests. |
| 11 | 4:50 | Search "Java" in the side column | Search and interests stay in view while the feed scrolls. |

Test email for step 7:

```bash
python3 -c "import smtplib; smtplib.SMTP('localhost', 3025).sendmail('hr@jumia.test', 'rabii@hired.test', 'Subject: Interview\n\nJumia invites you to an interview for the Software Engineer Intern role next Friday at 11:00.')"
```

## Likely questions

- **Why no JPA or Spring?** The course is about Jakarta EE basics: Servlets, Filters, JDBC with `PreparedStatement`, CDI. Every line can be explained.
- **How are users kept apart?** Every query filters on the user id from the session; there is no id from the client to trust.
- **Can one user abuse Discover?** One user alone cannot put a job in the feed (2 users needed) or choose its link (a link must be saved by 2 users; otherwise no link is shown). Fake accounts are the remaining gap: a real product would add email verification, sign-up rate limits and a Report button.
- **Where is the mailbox password?** Encrypted with AES-256-GCM; the key is in `.env`, not in the database.
- **What does the AI see?** The pasted posting, or an email that names a company the user tracks. Nothing is stored except the suggestion and the email subject.
