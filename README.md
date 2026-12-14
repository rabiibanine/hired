<p align="center">
  <img src="frontend/public/og-image.png" alt="Hired: track every job application in one place." width="600">
</p>

# Hired

Hired is a job application tracker. You create an account, log in, and keep track of every job you applied for: company, position, link to the posting, status, dates and notes. The dashboard shows your applications as a list or a Kanban board, reminds you what needs attention, and Insights shows how your search is going.

It is a university Java Enterprise Edition course project.

## Features

- **Account:** register, log in and log out (session-based, the session cookie is HttpOnly). After registering, pick the kinds of jobs you are looking for (Backend, Java, Internship...). Change those, your password, Discover sharing, or delete your account (and all its data) under Account settings.
- **Applications:** add, view, edit, archive and delete your own job applications. You only ever see your own data (Discover shows anonymous, opt-in job listings only).
- **Dashboard:**
  - Search, a status filter with a count per status, and sorting (applied date, last status change, company, status).
  - A **List | Board** switch: the board has one column per status, and you drag a card to change its status.
  - **Needs attention:** interviews coming up soon, follow-ups that are due, and applications with no answer for a while.
  - An **Archived** view for applications you are done with.
  - **Export CSV** of all your applications.
- **Detail page:** every fact about one application and a timeline of its status changes ("6 days later").
- **Next steps:** one interview date and time and one follow-up date per application. The interview downloads as a calendar file (.ics), or **subscribe** once (Account settings) and every interview and follow-up appears in Google Calendar, Outlook, Apple Calendar or Thunderbird and stays up to date. The **Upcoming** page lists what is coming: overdue, today, tomorrow, this week, later.
- **Insights:** totals, the interview rate, the median time to a first answer, applications by status and per week.
- **AI import (Google Gemini or OpenRouter, optional):** paste a job posting or a screenshot to prefill the new application form, or paste an email on the edit form to get a suggested status, interview time or follow-up date. Only suggestions: nothing is saved until you click Save.
- **Follow-up email (same AI, optional):** on an application's page, let AI write a short follow-up that fits its status (checking in, after an interview, about an offer, asking for feedback). Edit it, then copy it or open it in your email app; Hired sends nothing.
- **Discover:** jobs other Hired users track, ranked for you by a transparent score: how well the title matches the jobs you applied for and your job interests (so a brand-new account gets a personal feed), how often and how quickly the company answers (from everyone's status history), and how new the job is. Each card says why it is shown, and "Add to my applications" opens the form filled in. Search by company or position; full matches come first, then the best fit for you. Sharing is opt-in (Account settings) and anonymous: only company, position and link, and only once at least two people track the same job.
- **Email sync (same AI):** connect your mailbox in Account settings (Gmail and others with an app password, or the local test mail server). About once an hour Hired reads new emails that name a company you track, works out which application each one is about and what changes (status, interview time, follow-up date), and shows it on the dashboard with **Apply** and **Dismiss**. Other emails are skipped without being stored or sent to the AI; your emails are never marked read; only the subject and the suggestion are kept; the mailbox password is stored encrypted.
- **Smart paste (same AI, optional):** press Ctrl+V on any page (outside a text field) with a job posting or an email, or drop a screenshot on the page. A panel shows what it found: a posting opens the new application form filled in (pick one when a screenshot shows several jobs), an email about one of your applications offers its status change, saved only when you click Apply.

## Tech stack

| Layer    | Technology                                                                                  |
| -------- | ------------------------------------------------------------------------------------------- |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4, shadcn/ui (Base UI), lucide-react         |
| Backend  | Java (release 21, runs on JDK 25), Jakarta EE 11: Servlets, Filters, CDI, JDBC, JSON-B       |
| Server   | WildFly 42, in Docker                                                                       |
| Database | MySQL 9.7, in Docker                                                                        |

## Requirements

- [Docker](https://docs.docker.com/get-docker/) with Docker Compose. It runs MySQL, WildFly and the test mail server and builds the backend, so you do not need Java, Maven or WildFly installed.
- Optional, for the calendar and email demos: [Thunderbird](https://www.thunderbird.net/) (free), to subscribe to the calendar and to send test emails.
- [Node.js](https://nodejs.org/) 22 or newer, for the frontend.

## Getting started

Run these from the repository root unless a step says otherwise.

1. **Create your `.env` file** with the database credentials. It is gitignored; never commit it.

   ```bash
   cp .env.example .env
   ```

   Then open `.env`, change both passwords, and set `MAIL_ENCRYPTION_KEY` to a new key (`openssl rand -base64 32`; compose refuses to start without it). For the AI features, also paste a free Google AI Studio key into `GEMINI_API_KEY` (optional: without it, everything else works). You can use OpenRouter instead, or as a fallback when Gemini's free limit is reached: set `AI_PROVIDER`, `AI_FALLBACK`, `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` as explained in `.env.example`.

2. **Start the database and the backend.** The first run downloads the images and builds the backend, which takes a few minutes. Later runs are much faster.

   ```bash
   docker compose up -d --build
   ```

   MySQL starts first and loads `database/hired.sql` and `database/sample_data.sql`. WildFly starts once MySQL is ready and deploys the backend. The test mail server (GreenMail) starts next to them. The API is then at `http://localhost:8080/hired/api`.

3. **Start the frontend** (in a second terminal):

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **Open <http://localhost:5173>** and log in with a sample account, or register a new one. Every sample account uses the password `demo1234` (local test accounts, not real credentials):

   | Email                | Name                  | What it shows                                                              |
   | -------------------- | --------------------- | -------------------------------------------------------------------------- |
   | `rabii@hired.test`   | Rabii Banine          | **Main demo account**: 20 applications, profile picture, test mailbox      |
   | `akram@hired.test`   | Akram Asklou          | Software engineering, shares on Discover                                   |
   | `taha@hired.test`    | Mohammed Taha Slimani | Cybersecurity researcher, shares on Discover                               |
   | `ayman@hired.test`   | Ayman Machkour        | Cybersecurity tester, shares on Discover                                   |
   | `salma@hired.test`   | Salma Idrissi         | Data, shares on Discover                                                   |
   | `youssef@hired.test` | Youssef Alaoui        | Frontend, does not share (his applications never appear on Discover)        |

   The main account's 20 applications cover every case (interviews that passed without an update, interviews this week, due and overdue follow-ups, offers, rejections, archived ones), with dates relative to the day the database is created. The companies are real employers in Morocco and abroad; the applications, links and notes are made up. The other accounts' shared applications fill everyone's Discover feed.

   Presenting? Follow [docs/DEMO.md](docs/DEMO.md), a 5-minute click-through script with likely questions.

The Vite dev server forwards every `/api` request to WildFly, so the frontend and backend behave like one site.

### Try email sync

The test mail server in Docker stands in for a real mailbox: it has a mailbox `rabii@hired.test` (password `demo1234`, the main sample account's) and keeps mail in memory (empty again after a restart).

1. Log in as `rabii@hired.test`, open **Account settings**, **Email sync**, choose **Hired test mail server (demo)**, and connect with `rabii@hired.test` / `demo1234`. Only emails that arrive from now on are read.
2. Send an email to `rabii@hired.test`, as a recruiter would. In Thunderbird: add a mail account, choose **Configure manually**, email `rabii@hired.test`, password `demo1234`, incoming IMAP `localhost` port `3143`, outgoing SMTP `localhost` port `3025`, both with no connection security, outgoing with no authentication (this account also shows the mailbox, so you can see Hired leaves the email unread). Write something like "We would like to invite you to an interview on December 18 at 11:00 for the Software Engineer Intern role at Jumia". Without Thunderbird: `python3 -c "import smtplib; smtplib.SMTP('localhost', 3025).sendmail('hr@jumia.test', 'rabii@hired.test', 'Subject: Interview\n\nJumia invites you to an interview on December 18 at 11:00.')"`.
3. On the dashboard, click **Check now** in "From your emails" (Hired also checks on its own about once an hour, `MAIL_POLL_SECONDS`). The suggestion appears with Apply and Dismiss. An email that names none of your companies is skipped.

A real Gmail account works too (Google Account, Security, 2-Step Verification, App passwords; then choose Gmail and paste the app password), as long as Google allows app passwords for your account.

### Moving to another computer

Everything that runs the app is in the repository; only `.env` is not (it holds your passwords and API keys).

1. Install Docker, Node.js 22+ and Git (and Thunderbird for the demos).
2. `git clone` the repository. Line endings are fixed by `.gitattributes`, so a Windows clone works the same.
3. Copy your `.env` to the new computer by a private route (USB stick, password manager), or create a new one from `.env.example`. Never commit it or paste it into a chat. (With a new `MAIL_ENCRYPTION_KEY`, connected mailboxes have to be connected again; on a fresh database there are none.)
4. `docker compose up -d --build`, then `cd frontend && npm install && npm run dev`, as above. The database starts with the sample data; your own test data stays on the old computer.

## Everyday commands

| What                                       | Command                                              |
| ------------------------------------------ | ---------------------------------------------------- |
| Start everything                           | `docker compose up -d`                               |
| Rebuild and redeploy after a backend change | `docker compose up -d --build wildfly`              |
| Backend (WildFly) log                      | `docker compose logs -f wildfly`                     |
| MySQL shell                                | `docker compose exec mysql mysql -u hired -p hired`  |
| Stop everything (data is kept)             | `docker compose down`                                |
| Reset the database to the sample data      | `docker compose down -v`, then `docker compose up -d` |
| Test mail server log                       | `docker compose logs -f mail`                        |
| Frontend dev server                        | `cd frontend && npm run dev`                         |
| Frontend production build                  | `cd frontend && npm run build`                       |

The backend is compiled inside the Docker image, so a change to the Java code only shows up after `docker compose up -d --build wildfly`. Frontend changes appear in the browser right away.

The backend tests run during every image build. To run them without Docker you need JDK 25 and Maven: `cd backend && mvn clean package`.

## Project structure

```
backend/          Java backend (Maven WAR): servlets, services, DAOs, models
  Dockerfile      builds hired.war and the WildFly image
  docker/         WildFly setup script (MySQL driver and HiredDS datasource)
frontend/         React app (Vite)
database/         hired.sql (schema) and sample_data.sql (demo user and applications)
  migrations/     scripts that update a database created before a schema change
branding/         logo files and BRAND.md (colors, fonts, logo rules)
docs/             API.md (API contract), DECISIONS.md, STATUS.md, DEMO.md (demo script)
compose.yaml      MySQL and WildFly services
```

The backend follows one flow for every request: `AuthenticationFilter` → Servlet → Service → DAO → MySQL. Every query on job applications is limited to the logged-in user's id, which is taken from the session.

## API

All endpoints are under `http://localhost:8080/hired/api` and send and receive JSON, except the two file downloads (.ics and .csv). Everything except register and login needs a logged-in session. The full contract, with request and response bodies, is in [`docs/API.md`](docs/API.md).

| Method | Path                               | Description                                                       |
| ------ | ---------------------------------- | ----------------------------------------------------------------- |
| POST   | `/auth/register`                   | Create an account and log in                                      |
| POST   | `/auth/login`                      | Log in                                                            |
| POST   | `/auth/logout`                     | Log out                                                           |
| GET    | `/auth/me`                         | The logged-in user                                                |
| PUT    | `/auth/password`                   | Change your password                                              |
| DELETE | `/auth/me`                         | Delete your account and all its data                              |
| PUT    | `/auth/sharing`                    | Turn anonymous Discover sharing on or off                         |
| PUT    | `/auth/interests`                  | The kinds of jobs you are looking for                             |
| PUT    | `/auth/preferences`                | Save display preferences (board or list, list or calendar)        |
| GET    | `/applications`                    | Your applications, optional `?status=INTERVIEW`                   |
| GET    | `/applications/{id}`               | One application                                                   |
| POST   | `/applications`                    | Add an application                                                |
| PUT    | `/applications/{id}`               | Replace an application (also used by the board to move a card)    |
| DELETE | `/applications/{id}`               | Delete an application                                             |
| POST   | `/applications/{id}/archive`       | Archive an application                                            |
| DELETE | `/applications/{id}/archive`       | Restore an archived application                                   |
| GET    | `/applications/{id}/interview.ics` | The interview as a calendar file                                  |
| GET    | `/applications/export.csv`         | All your applications as a CSV file                               |
| GET    | `/events`                          | Status history of your applications, optional `?applicationId=3`  |
| GET    | `/discover`                        | Jobs other users track, ranked for you, optional `?q=java`        |
| POST   | `/calendar/link`                   | Create your calendar subscription link (shown once)               |
| DELETE | `/calendar/link`                   | Turn the calendar subscription off                                |
| GET    | `/calendar/{secret}.ics`           | The subscribed calendar; no login, the secret in the URL is the key |
| GET    | `/mailbox`                         | The connected mailbox (never its password)                        |
| PUT    | `/mailbox`                         | Connect a mailbox: test the login, store the password encrypted   |
| DELETE | `/mailbox`                         | Disconnect the mailbox                                            |
| GET    | `/inbox`                           | Email sync: connected?, pending suggestions, recently read emails |
| POST   | `/inbox/check`                     | Read your mailbox's new emails now                                |
| POST   | `/inbox/{id}/apply`                | Save an email's suggested change to its application               |
| POST   | `/inbox/{id}/dismiss`              | Dismiss an email's suggestion                                     |
| POST   | `/ai/parse-posting`                | Read a job posting (text or image) into a draft application       |
| POST   | `/ai/suggest-status`               | Suggest status and date changes from an email                     |
| POST   | `/ai/classify`                     | Smart paste: is it a job posting, an application email, or neither |
| POST   | `/ai/draft-follow-up`              | Write a follow-up email for one application                       |

## Troubleshooting

- **`docker compose` says "Set MAIL_ENCRYPTION_KEY in .env".** Your `.env` is older than email sync: add `MAIL_ENCRYPTION_KEY=` with the output of `openssl rand -base64 32` (see `.env.example`).
- **Email sync says "Could not reach the mail server".** For the demo mailbox, the test mail server is not running or still starting: `docker compose up -d mail`, wait a few seconds, then Check now. It keeps mail in memory, so after a restart the mailbox is empty; connect it again if Hired says the mailbox changed.
- **Check now says "the AI is busy".** Both AI providers failed twice in a row (free tiers are often overloaded or hit their per-minute limit). The email is not lost: click Check now again a minute later. The server log says which provider failed and why.
- **Reading the server log.** It is not a file in the project: WildFly writes it to the container's output, which Docker keeps until the container is recreated. `docker compose logs -f wildfly` follows it (Ctrl+C stops following; the server keeps running), `docker compose logs --since 30m wildfly | grep com.hired` shows only Hired's own lines. Docker Desktop shows the same under Containers, hired-wildfly, Logs.
- **"Hired can no longer read your mailbox password".** `MAIL_ENCRYPTION_KEY` changed since the mailbox was connected: connect it again in Account settings.

- **Google Calendar or Outlook.com show nothing from the calendar link.** They fetch the link from their own servers, which cannot reach `localhost`. Locally, use Thunderbird or Apple Calendar (they fetch from your computer; in Thunderbird, right-click the calendar and choose Synchronize to refresh at once). Google also refreshes subscribed calendars only every several hours.

- **"Something went wrong" on every page after pulling (database created before 2026-12-13).** Your database is missing newer tables or columns. Keep your data by running each script in `database/migrations/` that you have not run yet, in order, for example `docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" hired' < database/migrations/002_archived_at.sql`, or start over with `docker compose down -v` and `docker compose up -d` (deletes all data).
- **Port 3306, 8080 or 5173 is already in use.** Another MySQL, WildFly or dev server is running. Stop it, or check with `docker compose ps` whether the containers are already up.
- **The page shows "Cannot reach the server".** The backend is not running or still starting. Check `docker compose ps` and `docker compose logs -f wildfly`; it is ready once the log says `Deployed "hired.war"`.
- **Every request fails after changing the passwords in `.env`.** MySQL only reads the credentials and runs the SQL scripts when its data volume is empty, so the old password is still active and the backend cannot connect. Run `docker compose down -v` and `docker compose up -d` to start over (this deletes all data).
- **A backend change does not show up.** Rebuild it: `docker compose up -d --build wildfly`.
