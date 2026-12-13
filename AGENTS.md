# AGENTS.md: Hired

Rules for AI agents working in this repository. Read this file fully before any task.
Folder-specific rules live in `frontend/AGENTS.md` and `backend/AGENTS.md`. Both this file and the folder file apply; on conflict, the folder file wins.

## Project

Hired is a job application tracker. Users create an account, log in, and track their own job applications (company, position, link, status, date, notes) on a personal dashboard.

It is a university Java Enterprise Edition course project. The team must be able to explain every line during the demo, so code must stay simple and conventional.

## MVP scope: build only this

1. Register, log in, log out (session-based).
2. Create, view, edit and delete the logged-in user's own job applications.
3. Dashboard: the user's applications, filterable by status, with a count per status.
4. Next steps: one interview date and time and one follow-up date per application, a "Needs attention" list on the dashboard, a calendar file (.ics) download for the interview, and search.
5. AI import (Google Gemini or OpenRouter, chosen in `.env`): prefill the create form from a pasted job posting or screenshot, and suggest a status change from a pasted email. Suggestions only; the user saves.
6. Discover: a ranked, searchable feed of jobs other users track, from users who opt in to anonymous sharing (company, position, job link only; a job needs 2+ users), personalized by the user's applications and the job interests asked after registration.
7. Email sync: users connect their own mailbox (IMAP with an app password; locally a GreenMail test mail server in Docker), Hired checks it hourly, and the dashboard shows the AI's suggested changes with Apply and Dismiss. Suggestions only; the email body is never stored; the mailbox password is stored encrypted.

Out of scope unless `docs/STATUS.md` lists it: companies, an interviews table (several rounds), reminder notifications, feedback, profile editing (except changing the password, job interests, Discover sharing and deleting the account), file uploads, sending emails (reading them is item 7), admin features, dark mode, translations. Do not build or scaffold these. If a task seems to need one, ask.

## Repository map

```
AGENTS.md         this file
branding/         logo master files + BRAND.md (visual source of truth)
frontend/         React app (Vite)            -> frontend/AGENTS.md
backend/          Java WAR (Maven, servlets)  -> backend/AGENTS.md
database/         hired.sql (schema, source of truth), sample_data.sql
docs/             STATUS.md, DECISIONS.md, API.md (shared working memory), DEMO.md (demo script)
documentation/    course deliverables (specs, diagrams, screenshots). Do not edit unless asked.
```

## Stack (pinned)

| Layer    | Technology                                                                                                                                                 |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | React 19, Vite 8, React Router 7 (`react-router-dom`), Tailwind CSS 4, shadcn/ui (Base UI variant), lucide-react. JavaScript (`.jsx`/`.js`), no TypeScript |
| Backend  | Java (compiled for release 21, runs on JDK 25), Jakarta EE 11 Web API, plain Servlets + Filters, JDBC DAOs, JSON-B                                         |
| Server   | WildFly 42 (Jakarta EE 11) on JDK 25, in Docker (`compose.yaml` service `wildfly`, image built by `backend/Dockerfile`)                                    |
| Mail     | GreenMail 2.1.3 test mail server in Docker (`compose.yaml` service `mail`), standing in for a user's mailbox: `rabii@hired.test`, SMTP `localhost:3025`, IMAP `localhost:3143` |
| Database | MySQL 9.7 (Docker, `compose.yaml`), database `hired`, accessed only through the WildFly DataSource `java:jboss/datasources/HiredDS`                        |

## Running

Run each toolchain's commands inside its own folder. Never create `package.json`, `pom.xml`, `node_modules` or build output at the repo root.

```bash
# Database (MySQL 9.7 in Docker, from the repo root; credentials in .env, see .env.example)
docker compose up -d mysql                         # only the database: localhost:3306, database "hired"
docker compose exec mysql mysql -u hired -p hired  # SQL shell
docker compose down -v                             # wipe data; SQL scripts re-run on next start

# Backend: WildFly in Docker, built from backend/ (Maven runs inside the image build)
docker compose up -d --build                       # MySQL + WildFly; API at http://localhost:8080/hired/api
docker compose up -d --build wildfly               # after a backend code change: rebuild and redeploy
docker compose logs -f wildfly                     # server log

# Frontend
cd frontend && npm run dev                         # http://localhost:5173, /api is proxied to WildFly
```

The WildFly server setup (MySQL driver, `HiredDS` datasource) lives in `backend/docker/configure-wildfly.cli` and `backend/Dockerfile`. Change them only when a task asks for it.

## Allowed technologies

- Backend: Jakarta Servlets, Filters, HttpSession, CDI (`@ApplicationScoped`, `@Inject`), JSON-B, JDBC with `PreparedStatement`, DataSource via JNDI (`@Resource`), Jakarta Mail (IMAP, email sync only), Jakarta Concurrency (`ManagedScheduledExecutorService`, email sync only), Maven, WildFly.
- Frontend: only the packages already in `frontend/package.json`.

## Not allowed without asking first

- JPA/Hibernate or any ORM, Spring (any part), JAX-RS, EJB, Lombok, JWT libraries.
- Any new Maven dependency or npm package.
- TypeScript, other CSS frameworks, other component libraries, other icon sets.

If a task seems to need something outside the allowed list, stop and ask instead of adding it.

## Code principles

- Simple and readable over clever. No layers or abstractions beyond those described in the folder rules.
- All identifiers, file names, database names, JSON fields and comments are in English.
- Comments explain why, not what.
- Make the smallest change that completes the task. Do not refactor or reformat unrelated code.
- The product name in any text is "Hired". The stylized `h!red` exists only in the logo artwork.

## Security baseline (always applies)

- Never commit secrets: passwords, database credentials, `.env` files. Credentials live only in `.env`; the WildFly datasource reads them from the container environment at startup.
- SQL only through `PreparedStatement` with parameters. Never build SQL by concatenating input.
- Every query on user data is restricted to the logged-in user's id, taken from the session (for the calendar feed, from the secret in its URL, see `CalendarFeedService`). The one exception is `DiscoverDAO`: it reads other users' rows only when they opted in, and returns only company, position, job link and counts (see `docs/DECISIONS.md`).
- Never return, print or log passwords or password hashes (connected mailbox passwords included; they are stored only encrypted, see `CryptoUtil`).
- Never log or store the content of a user's emails.
- Validate all input on the backend. Frontend validation is only for user experience.

## Working memory: docs/

- At the start of every task, read `docs/STATUS.md`.
- Before creating, changing or calling an endpoint, read `docs/API.md`. If you change the contract, update `docs/API.md` in the same change.
- Before reopening a settled choice, check `docs/DECISIONS.md`. When the team makes a new decision, add one line there.
- At the end of every task, update `docs/STATUS.md`: tick what is done, add a one-line note, add any known issue you found. Keep it short and delete stale notes.

## Pointers

- Any UI, styling, color, font, icon or logo work: read `branding/BRAND.md` first.
- Database schema: `database/hired.sql` is the source of truth.

## Git

- `main` is protected: it only changes through reviewed pull requests. Never commit or push to `main` directly, never force-push, and never merge a pull request yourself.
- Work on a branch per task, created from an up-to-date `main`: `feat/<short-name>`, `fix/<short-name>`, `docs/<short-name>` or `chore/<short-name>` (example: `feat/login-page`). If you are on `main` when a task starts, create the branch before changing any file.
- Do not commit, push or open a pull request unless asked.
- When asked to commit: small, focused commits with messages like `feat: add login page` (types: feat, fix, docs, style, refactor, chore).
- When asked to open a pull request: push the branch and open the PR against `main` with a short description of what changed and how it was verified. The team reviews and merges.
- Never commit `node_modules/`, `dist/`, `target/` or `.env`.

## When unsure

Ask instead of guessing: unclear requirements, a missing decision, or anything outside the MVP scope.
