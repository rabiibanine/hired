# Status: Hired

How to use this file (agents and humans):

- Read it at the start of every task. Update it at the end: tick what is done, move items between sections, add one-line notes.
- Keep it under about 60 lines. Delete notes older than a week; git history keeps the details.
- Items marked (human) are done by the team by hand. Agents do not do them.

## In progress

- (none)

## Next, in order

1. (none planned)

Dropped: interview prep, .eml drop, adding several applications at once.

## Done

- [x] Side columns no longer squash their cards on short windows (`*:shrink-0` in `PageColumns`); the column scrolls instead.
- [x] Layout and preferences: view choices saved on the account (`applications_view` board/list, board by default; `upcoming_view` list/calendar; `PUT /api/auth/preferences`; migration `006_view_preferences.sql`). `PageColumns` layout: applications (updates on the side), Discover (search and job interests on the side, saved at once), Account (section links on the left). Upcoming: month calendar view (`UpcomingCalendar`). Side columns are sticky on wide screens. Insights: headline for the last 30 days, week-over-week change, funnel (applied, answered, interview, offer), fastest companies, still waiting; all computed in the browser from applications and status history. Frame `max-w-7xl`.
- [x] Demo polish: Discover link only when 2+ users saved it; past interviews ask for an update (Needs attention + check-in on the application page); sample data rewritten (20 demo applications covering every case, dates relative to today); pages load on demand; `docs/DEMO.md` demo script.
- [x] Moroccan sample data: 6 test accounts (main `rabii@hired.test` with 20 applications and a profile picture; Akram, Taha, Ayman, Salma share on Discover; Youssef does not), real employers with made-up applications and `.example` links. Optional `users.avatar_url` (migration `007_avatar_url.sql`), shown in the top bar; set only by sample data.
- [x] Email sync: users connect their own mailbox (Account settings, `MailboxCard`; IMAP 993/SSL with an app password, or the GreenMail test server `rabii@hired.test` in compose). Password AES-256-GCM encrypted (`CryptoUtil`, `MAIL_ENCRYPTION_KEY`). `MailPoller` checks every connected mailbox hourly; only new emails (UID), read-only with peek; only emails naming a tracked company go to `AiService.classify`; "From your emails" dashboard card (Apply/Dismiss/Check now). Tables `mail_accounts`, `inbox_emails` (migration `005_email_sync.sql`). `.gitattributes` (LF), README "Moving to another computer". The AI is tried twice per email; when it still fails, Check now shows "the AI is busy" (`aiBusy`) and the email waits for the next check; 429 refusals are logged. 75 unit tests.
- [x] Calendar subscription: "Calendar subscription" card in Account settings (create link, shown once; new link; turn off), `GET /api/calendar/{secret}.ics` without a session (interviews + all-day follow-ups, archived left out, no notes), secret hashed with SHA-256 (`TokenUtil`), migration `004_calendar_feed.sql`, link from Upcoming. 62 unit tests. Demo with Thunderbird (Synchronize); Google cannot reach localhost.
- [x] Discover (`/discover`, nav item): jobs other users track, ranked by 0.6 title match + 0.25 company responsiveness + 0.15 freshness, with reasons; "Add to my applications" prefills the form. Opt-in anonymous sharing in Account settings (`PUT /api/auth/sharing`, `users.share_applications`, migration `003_share_applications.sql`); a job needs 2+ sharing users and must be from the last 60 days. Search (`?q=`, full matches first). Job interests asked on `/welcome` after registering and in Account settings (`PUT /api/auth/interests`) personalize new accounts. Bottom nav shows icons only on phones. Five extra sample users. 55 unit tests.
- [x] Follow-up email draft: "Follow-up email" card on the detail page (`POST /api/ai/draft-follow-up`), purpose by status, editable, Copy and Open in email app. AI privacy note shared (`AiNotice`), now provider-neutral. 39 unit tests.
- [x] AI providers: Gemini or OpenRouter (`AI_PROVIDER`), optional fallback to the other (`AI_FALLBACK`) when one hits its limit or is down. 37 unit tests. Checked live: every AI endpoint on OpenRouter (text and screenshot), and Gemini failing over to OpenRouter.
- [x] Smart paste: Ctrl+V of text or a screenshot (outside text fields) or dropping an image on any logged-in page; `POST /api/ai/classify`; panel offers "Create application" (pick one of several jobs) or the matched application's status change (Apply saves). 29 unit tests.
- [x] Kanban board: List | Board toggle on the dashboard (`?view=board`), one column per status, drag a card (or use its "Move to" menu) to change the status; the card moves at once and moves back if saving fails.
- [x] CSV export (`GET /api/applications/export.csv`, Export CSV button on the dashboard; all applications incl. archived; Excel-friendly UTF-8, formula cells defused). 24 unit tests.
- [x] Account settings (`/account`, from the account menu): change password (`PUT /api/auth/password`, new session id afterwards) and delete account (`DELETE /api/auth/me`, password required, cascades to all data). 20 unit tests.
- [x] Sorting (applied date, last status change, company, status; `?sort=`) and archiving (`archived_at`, archive/restore endpoints, "Archived" view on the dashboard, buttons on cards and the detail page; archived apps left out of Needs attention and Upcoming, kept in Insights). Migration `002_archived_at.sql`.
- [x] Application detail page (`/applications/:id`) with a status timeline ("N days later" between steps); cards, Needs attention and Upcoming link to it; edit returns to it. Insights: interview rate and median time to first answer from the history. "No reply" restarts when an application is moved back to Applied.
- [x] Status history (backend): `application_events` table, events written in the same transaction on create and on status change, `GET /api/events`, `statusChangedAt` on applications, migration for existing databases.
- [x] Arc 3, PR 2: collapsible (closed by default) "Import with AI" on the create form (paste text, paste or choose a screenshot; fills only the fields found and lists them) and "Update from email" on the edit form (suggestion with Apply/Dismiss; Apply only changes the form). Both show a Gemini free-tier privacy note.
- [x] Arc 3, PR 1: `POST /api/ai/parse-posting` (text or screenshot) and `POST /api/ai/suggest-status` via Google Gemini (`GEMINI_API_KEY`, `GEMINI_MODEL` in `.env`); answers re-validated, nothing stored; 16 unit tests.
- [x] Arc 2, PR 2: Insights page (`/insights`: number tiles, by-status bars, applications per week for 8 weeks), computed in the frontend; `BottomNav` is a pill of links (Applications, Upcoming, Insights) with + Add as a separate floating coral circle.
- [x] Arc 2, PR 1: white raised top bar with account menu (`DropdownMenu`), floating `BottomNav` (Applications, + Add, Upcoming; equal-width links), Upcoming page (`/upcoming`, grouped Overdue/Today/Tomorrow/This week/Later), shared `AddToCalendarLink`, "See all upcoming" in Needs attention.
- [x] Arc 1 frontend: interview and follow-up fields in `ApplicationForm`, dates and "Add to calendar" on `ApplicationCard`, `NeedsAttention` on the dashboard (interviews within 7 days, due follow-ups, no reply for 14+ days), search in `?q=`, date helpers in `src/lib/dates.js`.
- [x] Arc 1 backend: `interview_at` and `follow_up_date` (schema, API, validation), relative dates in the sample data, `GET /api/applications/{id}/interview.ics` (`CalendarUtil` + JUnit test).
- [x] MVP folder structure committed.
- [x] Frontend scaffold: Vite + React, Tailwind v4, shadcn init (Base UI, `base-vega`), lucide-react, react-router-dom, font packages.
- [x] Backend `pom.xml`: WAR, Jakarta EE 11 API. `mvn clean package` builds `hired.war`.
- [x] Known issues fixed: lint rules relaxed for generated `src/components/ui/` files (`npm run lint` passes); `favicon.ico`, `apple-touch-icon.png`, `og-image.png` added and linked in `index.html`; empty root `package-lock.json` removed.
- [x] README: what Hired is, setup with Docker Compose, everyday commands, structure, API overview, troubleshooting.
- [x] WildFly 42 (JDK 25) in Docker: `backend/Dockerfile`, `backend/docker/configure-wildfly.cli`, service `wildfly` in `compose.yaml`. A local WildFly install is no longer needed.
- [x] Brand guidelines: `branding/BRAND.md`.
- [x] Agent rules and docs: `AGENTS.md` files, `docs/`.
- [x] Database: `hired.sql` schema and `sample_data.sql` (demo user + 5 applications); load cleanly in the Docker MySQL 9.7 (`compose.yaml`).
- [x] Brand tokens: colors, fonts and radius from `BRAND.md` in `src/index.css`; fonts imported in `src/main.jsx`.
- [x] Vite dev proxy: `/api` -> WildFly `/hired`, with `cookiePathRewrite`.
- [x] Backend auth: register, login, logout, me; `AuthenticationFilter`; session config in `web.xml`. `PasswordUtilTest` checks the sample hash.
- [x] Backend applications CRUD: `JobStatus`, `JobApplication`, `JobApplicationDAO`, `JobApplicationService`, `JobApplicationServlet` (`/api/applications`, all queries scoped to the session user).
- [x] Logo: `Logo.jsx` (full, icon, reversed, boxed) in Navbar and AuthLayout; `public/favicon.svg` is the boxed icon.
- [x] Frontend applications: Dashboard (list, status filter in `?status=`, counts, empty states, delete with confirmation), `ApplicationCard`, `StatusBadge`, `ApplicationForm` (create and edit), `applicationService.js`.
- [x] Frontend auth: `api.js`, `authService.js`, `AuthContext`, `useAuth`, `ProtectedRoute`, `Navbar`, layouts, Login, Register, routes. Vite template files removed.

## Known issues

- `npm run build` warns that the main JS chunk is over 500 kB (all pages in one bundle). Harmless for the demo; route-level code splitting would remove it.

## Notes

- 2026-12-11: sample data login is `demo@hired.test` / `demo1234`.
- 2026-12-11: backend auth tested with curl on WildFly, directly and through the Vite proxy (cookie path rewrite works).
- 2026-12-11: frontend auth clicked through in the browser by the team: login, wrong password, reload, logout, register, redirects all work.
- 2026-12-11: applications API tested with curl: CRUD, status filter, validation errors, 404/405, and a second user cannot read, change or delete the demo user's rows. JSON now includes null fields.
- 2026-12-11: Dashboard and application form clicked through in the browser by the team: list, filters, counts, create, edit, delete, not-found page, narrow layout.
- 2026-12-11: logo and favicon checked in the browser by the team (login, register, navbar, tab icon).
- 2026-12-11: WildFly in Docker tested: HiredDS binds, hired.war deploys, login/list/create/delete/logout work directly and through the Vite proxy.
- 2026-12-11: team checked the app in the browser against WildFly in Docker; everything works.
- 2026-12-11: README steps tested on a fresh clone with `.env.example`: compose build and start, npm install, dev server, demo login.
- 2026-12-11: arc 1 backend tested with curl (new fields, validation, .ics format and errors, other user gets 404). Schema changed: run `docker compose down -v` once to recreate the database.
- 2026-12-11: arc 1 frontend clicked through in the browser by the team: Needs attention, card dates, calendar download, edit keeps dates, search with filters, narrow layout.
