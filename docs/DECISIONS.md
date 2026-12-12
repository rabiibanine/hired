# Decisions: Hired

Settled choices and why. Agents: do not propose reversing one of these unless asked. New decision: add one line at the bottom.

| Date       | Decision                                                                                  | Reason                                                                     |
| ---------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 2026-12-10 | Product name "Hired"; stylized `h!red` only in the logo                                   | Readable and searchable in text; the stylized form is brand artwork        |
| 2026-12-10 | MVP has two entities: `users` and `job_applications`; company is a text column            | Smallest scope that delivers a working, personalized demo                  |
| 2026-12-10 | Class name `JobApplication`, not `Application`                                            | Avoids a clash with `jakarta.ws.rs.core.Application` and general ambiguity |
| 2026-12-10 | All code, database names and JSON fields in English                                       | One language across frontend, backend and API                              |
| 2026-12-10 | Plain Servlets, not JAX-RS                                                                | Matches the course                                                         |
| 2026-12-10 | JDBC DAOs, not JPA                                                                        | Matches the course                                                         |
| 2026-12-10 | Session auth (`HttpSession`), not JWT                                                     | Native to Jakarta EE, no extra dependency                                  |
| 2026-12-10 | Vite dev proxy, no CORS filter                                                            | Same origin in development, so the session cookie just works               |
| 2026-12-10 | DataSource configured in WildFly, looked up via JNDI                                      | Container-managed connections, no credentials in code                      |
| 2026-12-10 | JSON-B for JSON, not Gson                                                                 | Provided by WildFly, no extra dependency                                   |
| 2026-12-10 | Brand colors coral/charcoal; primary button label is charcoal on coral                    | White on coral fails contrast for normal-size text                         |
| 2026-12-10 | Fonts self-hosted with `@fontsource-variable`                                             | Faster, works offline during the demo                                      |
| 2026-12-11 | Tailwind v4, configured in CSS (no `tailwind.config.js`)                                  | Current Tailwind version                                                   |
| 2026-12-11 | shadcn/ui Base UI variant (default), not Radix                                            | Kept the shadcn default; agents must use `render`, not `asChild`           |
| 2026-12-11 | WildFly 42 (Jakarta EE 11), Java release 21, run on JDK 25                                | Latest WildFly; JDK 25 is its recommended runtime                          |
| 2026-12-11 | Passwords: PBKDF2-HMAC-SHA256 from the JDK, 600,000 iterations, random salt               | Standard, no extra dependency                                              |
| 2026-12-11 | CDI for wiring: DAOs and services are `@ApplicationScoped` beans, injected with `@Inject` | Covered in the course; the idiomatic Jakarta EE way                        |
| 2026-12-11 | `job_applications.status` is a MySQL `ENUM` of the four statuses                           | The database rejects invalid values; matches the Java `JobStatus` enum     |
| 2026-12-11 | Password hash Base64 is standard (`java.util.Base64.getEncoder()`, with padding)          | The precomputed demo user hash in `sample_data.sql` uses it                |
| 2026-12-11 | JSON responses include null fields (`JsonbConfig.withNullValues(true)`)                    | The frontend always gets every field listed in `docs/API.md`               |
| 2026-12-11 | WildFly runs in Docker Compose next to MySQL; the image builds the WAR and configures the datasource by CLI script | One command to run the backend; no hand-configured local server; credentials only in `.env` |
| 2026-12-11 | One `interview_at` (DATETIME, no time zone) and one `follow_up_date` per application, not an interviews table | Covers the next interview and follow-up; much smaller than modelling every round |
| 2026-12-11 | Interview calendar export is a hand-built `.ics` download, not a Google/Outlook integration | Works with every calendar app, no OAuth or stored tokens, about 30 lines of Java |
| 2026-12-11 | Page navigation is a floating bottom pill (`BottomNav`: a pill of equal-width links, with + Add as a separate coral circle floating to its right); the top bar is white with `shadow-sm` and only has the logo and account menu | One dark element instead of two stacked bars; the + Add button stays one tap away on every page |
| 2026-12-12 | Insights numbers are computed in the frontend; response rate = Interview + Offer + Rejected over all applications | Same data the dashboard already loads; only the current status is stored, so a status history table would be needed for a true interview rate |
| 2026-12-13 | AI import uses Google Gemini (free AI Studio key) through the JDK `HttpClient`, with JSON output forced by a response schema | No new dependency; free for the demo. Free-tier input may be used by Google, so the UI warns against pasting private data |
| 2026-12-13 | AI results are suggestions only, re-validated on the server, and never saved without the user; screenshots are processed in memory and never stored | Keeps "file uploads" out of scope and limits prompt injection to a suggestion the user sees |
| 2026-12-13 | Status history in `application_events` (status + time), written in the same JDBC transaction as the application; existing databases upgrade with `database/migrations/001_application_events.sql` | Real timelines and interview rate on Insights; a transaction keeps history and application consistent |
| 2026-12-13 | Change password and delete account are allowed (the rest of "profile editing" stays out of scope) | Basic account hygiene and data deletion, asked for by the team |
| 2026-12-13 | Insights shows interview rate (ever reached Interview or Offer) and the median days to the first answer, from the status history; "response rate" and "active" tiles removed | The history makes these possible; the median is not skewed by one slow company |
| 2026-12-13 | Archiving is a nullable `archived_at` column changed through `POST`/`DELETE /api/applications/{id}/archive`, not a PUT field; sorting is done in the browser with `?sort=` in the URL | PUT is a full replacement, so a field would be reset by every edit; the list is already loaded in the browser |
| 2026-12-13 | Login hardening (lockout, SameSite cookie) is skipped | The course is about Java EE, not security; the time goes to features instead |
| 2026-12-13 | CSV export is built on the server (`CsvUtil`) and downloaded through a plain link | Same pattern as the .ics download; keeps the escaping rules in one tested Java class |
| 2026-12-13 | The Kanban board is a second dashboard view (`?view=board`) using the browser's native drag and drop, plus a "Move to" menu; a move is a normal `PUT` | No new package; native drag and drop does not work with keyboard or touch, so the menu covers those; the PUT already records the status event in a transaction |
| 2026-12-13 | Smart paste is one Gemini call (`POST /api/ai/classify`) that both classifies and extracts; a screenshot with several jobs lists them and the user picks one; dropping works for images only; an email's changes are saved only when the user clicks Apply | One call is faster and cheaper than classify-then-extract; adding several applications at once needs its own form (later); dragged text is fired by ordinary text selection too |
