# backend/AGENTS.md

Applies to everything in `backend/`. The root `AGENTS.md` also applies.

## Commands (run inside backend/)

```bash
mvn clean package                  # builds target/hired.war and runs the tests (needs a local JDK and Maven)
```

WildFly runs in Docker. From the repo root:

```bash
docker compose up -d --build wildfly   # builds the WAR inside the image, deploys it, (re)starts WildFly
docker compose logs -f wildfly         # server log
```

- `Dockerfile`: stage 1 builds `hired.war` and fetches the MySQL driver with Maven; stage 2 is WildFly 42 (JDK 25), configured by `docker/configure-wildfly.cli` (driver module `com.mysql`, datasource `HiredDS` with `${env.*}` credentials from `.env`), with the WAR in `standalone/deployments/`.
- Context root: `/hired`. All API servlets are mapped under `/api/*`, so the full base is `http://localhost:8080/hired/api`.

## Versions and namespace

- Compiled for Java release 21, runs on JDK 25.
- Jakarta EE 11 Web API (`jakarta.platform:jakarta.jakartaee-web-api:11.0.0`, scope `provided`): WildFly supplies it at runtime.
- Jakarta EE APIs use the `jakarta.*` namespace. Never import `javax.servlet.*`, `javax.json.*` or other `javax.*` EE packages.
- Exception: `javax.sql.DataSource`, `javax.naming.*` and `javax.crypto.*` are part of the JDK and are correct.

## Architecture

Request flow: `AuthenticationFilter` -> Servlet -> Service -> DAO -> MySQL.

| Package                | Responsibility                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `com.hired.controller` | Servlets. Parse the request, call the service, write the JSON response. No SQL, no business rules.                               |
| `com.hired.service`    | Business rules and validation. No servlet API classes (no `HttpServletRequest`). `AiService` builds prompts and checks AI answers through the `AiClient` interface; `GeminiClient` and `OpenRouterClient` are the only classes that call an AI provider (JDK `HttpClient`), and `AiClientProducer` picks one (plus `FallbackAiClient`) from `.env`. |
| `com.hired.dao`        | JDBC only. One DAO per table, maps rows to and from model objects. No business rules. `DiscoverDAO` is the one read-only DAO across tables (see Database). |
| `com.hired.model`      | Plain JavaBeans: `User`, `JobApplication`, `ApplicationDraft`, `StatusSuggestion`, `DiscoverJob`, `InboxEmail`, `MailAccount`, enum `JobStatus`. Public no-arg constructor, getters and setters (JSON-B needs them). |
| `com.hired.filter`     | `AuthenticationFilter`.                                                                                                          |
| `com.hired.util`       | `JsonUtil` (JSON-B helpers), `PasswordUtil` (PBKDF2), `CalendarUtil` (.ics), `CsvUtil`, `TokenUtil` (calendar feed secrets), `MailTextUtil` (HTML email to text), `CryptoUtil` (AES-GCM for mailbox passwords). |

### Wiring (CDI)

DAOs and services are CDI beans annotated `@ApplicationScoped`. Each layer gets the one below it with `@Inject`. Never create services or DAOs with `new`.

```java
@ApplicationScoped
public class JobApplicationDAO {

    @Resource(lookup = "java:jboss/datasources/HiredDS")
    private DataSource dataSource;

    public List<JobApplication> findByUser(long userId) {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(
                 "SELECT * FROM job_applications WHERE user_id = ?")) {
            // ...
        }
    }
}

@ApplicationScoped
public class JobApplicationService {

    @Inject
    private JobApplicationDAO dao;
}

@WebServlet("/api/applications/*")
public class JobApplicationServlet extends HttpServlet {

    @Inject
    private JobApplicationService service;
}
```

- `@ApplicationScoped` makes one shared instance, so beans must not keep per-request or per-user state in fields. Pass the user id as a method parameter.
- Bean classes need a no-arg constructor (the default one is fine) and must not be `final`.
- No `beans.xml` is needed: `@ApplicationScoped` is enough for WildFly to discover the bean.
- Models (`User`, `JobApplication`) are plain objects, not beans.
- DAOs open one `Connection` per operation with try-with-resources. Never keep a `Connection` in a field. Never use `DriverManager`. Never hardcode database URLs or credentials.

## Servlet conventions

- Register servlets and filters with `@WebServlet` and `@WebFilter`. `web.xml` only holds the session configuration.
- One servlet per resource. Route on `request.getPathInfo()`: `null` or `/` means the collection, `/{id}` means one item. A non-numeric id returns 404.
- Implement `doGet`, `doPost`, `doPut`, `doDelete` as needed. Anything else returns 405.
- Call `request.setCharacterEncoding("UTF-8")` before reading a body. Responses are `application/json;charset=UTF-8`, written through `JsonUtil`.
- Status codes: 200 OK, 201 Created (body is the created object), 204 No Content (delete, logout), 400 validation error, 401 not logged in, 404 not found or not owned by the user, 405 method not allowed, 409 conflict (email already registered), 500 unexpected error, 502 the AI service failed, 503 AI not configured (no key for the chosen provider).
- Error body is always `{"error": "Human-readable message"}`.
- Catch exceptions in the servlet. Log the details server-side; send the client a generic message for 500. Never send stack traces or SQL errors to the client.

## Authentication

- Session-based (`HttpSession`). No JWT.
- On successful login or registration: get or create the session, call `request.changeSessionId()` (prevents session fixation), then store the attribute `userId` (`Long`).
- Logout: `session.invalidate()`, return 204.
- Change password (`PUT /api/auth/password`): verify the current password, store a new PBKDF2 hash, then `request.changeSessionId()`.
- Delete account (`DELETE /api/auth/me`): verify the password, delete the user (foreign keys cascade to applications and events), `session.invalidate()`.
- `AuthenticationFilter` is mapped to `/api/*`. It lets `/api/auth/login`, `/api/auth/register` and the calendar feed (`/api/calendar/{secret}.ics`, exactly one path segment) through; for every other path, a missing session or missing `userId` returns 401 with the JSON error body.
- Calendar feed: the user comes from the secret in the URL (`TokenUtil`: 32 random bytes, only the SHA-256 hex stored in `users.calendar_token_hash`). Never log the feed URL, never return the secret except once from `POST /api/calendar/link`, never put notes in the feed.
- Servlets always take the user id from the session. Never trust a user id from the URL, query string or request body.
- `web.xml` session config: cookie `http-only` true, session timeout 30 minutes.

## Passwords (PasswordUtil)

- Algorithm: `PBKDF2WithHmacSHA256` through `javax.crypto.SecretKeyFactory` (JDK only, no dependency).
- Per password: a new 16-byte salt from `SecureRandom`, 600,000 iterations, 256-bit derived key.
- Stored in one column as: `pbkdf2_sha256$600000$<base64 salt>$<base64 hash>`.
- Verify by recomputing with the stored salt and iteration count, and compare with `MessageDigest.isEqual` (constant time).
- A failed login always returns the same message, "Invalid email or password", whether or not the email exists.
- Do not change the algorithm or parameters without a `docs/DECISIONS.md` entry.

## Database

- Schema source of truth: `database/hired.sql`. A schema change updates `hired.sql` and the data model in `docs/API.md` together.
- Tables: `users`, `job_applications`, `application_events` (status history: no `user_id`, so reads join `job_applications` and filter on its `user_id`; written by `JobApplicationDAO` in the same transaction through `ApplicationEventDAO.insert(conn, ...)`). Table and column names are snake_case; Java names are camelCase; the DAO maps between them.
- Every `job_applications` query includes `user_id = ?`, including get, update and delete by id. A row that exists but belongs to someone else is treated as not found (404).
- `mail_accounts` and `inbox_emails` (email sync, `MailAccountDAO`, `InboxEmailDAO`): keyed by `user_id`, so every query filters on it like `job_applications`. Store only the subject and the suggestion, never the email body; the mailbox password only as `CryptoUtil` output.
- Exception: `DiscoverDAO` (read-only, across tables) reads other users' applications for Discover. Its queries must keep `u.share_applications = TRUE` and `a.user_id <> ?`, and must never select notes, interview or follow-up dates, or user names and emails. Scoring lives in `DiscoverService`.
- `PreparedStatement` with parameters only.
- Dates: `LocalDate` for `DATE` columns, `LocalDateTime` for timestamps, read with `rs.getObject("column", LocalDate.class)`.
- Emails are stored trimmed and lowercase.

## JSON (JsonUtil)

- JSON-B (`jakarta.json.bind`), one shared `Jsonb` instance.
- Helpers: read a request body into a class, write an object with a status code, write an error.
- Dates serialize as ISO strings (`2026-12-11`).
- `User.passwordHash` is annotated `@JsonbTransient` so it can never appear in a response.

## Validation (service layer)

| Field                 | Rule                                                                      |
| --------------------- | ------------------------------------------------------------------------- |
| `email`               | Required, basic email format, max 255 characters                          |
| `password`            | Required, at least 8 characters (register only)                           |
| `fullName`            | Required, max 100 characters                                              |
| `company`, `position` | Required, trimmed, max 150 characters                                     |
| `jobUrl`              | Optional, max 500 characters, must start with `http://` or `https://`     |
| `status`              | One of `APPLIED`, `INTERVIEW`, `OFFER`, `REJECTED`; defaults to `APPLIED` |
| `appliedDate`         | Optional, ISO date                                                        |
| `notes`               | Optional, max 5000 characters                                             |
| `jobInterests`        | List of texts, each trimmed and max 50 characters, at most 10, duplicates dropped |
| `q` (Discover search) | Optional, max 100 characters                                              |

Validation failures throw a dedicated exception that the servlet turns into a 400 with the message.

## Email sync

- `MailboxReader` is the only class that talks to mail servers (Jakarta Mail, IMAP): read-only, with peek (never marks emails read), only emails newer than the stored UID. `MailboxService` connects and disconnects (validation, login test, encryption; `MAIL_ENCRYPTION_KEY` from `.env`). `MailPoller` runs `InboxService.checkAll()` every `MAIL_POLL_SECONDS` on WildFly's `ManagedScheduledExecutorService`; never start threads yourself.
- Only real mail servers on port 993 with SSL; plain IMAP only for exactly `MAIL_TEST_SERVER`. Do not loosen this (it keeps the server from probing other hosts).
- `InboxService` sends an email to the AI (`AiService.classify`, as for smart paste) only when it names one of the user's companies. A suggestion is applied only by the user, through `JobApplicationService.update`.
- Never log or store email content (bodies, senders) or the mailbox password; log counts and states only.
- Status codes: `PUT /api/mailbox` answers a refused login or unreachable server with 400 (the user fixes the form); `POST /api/inbox/check` answers them with 503.

## Do not

- Use JPA/Hibernate, Spring, JAX-RS, EJB or Lombok.
- Create services or DAOs with `new` (inject them).
- Use `DriverManager` or build SQL from strings.
- Put SQL outside DAOs or business rules inside servlets.
- Add a Maven dependency without asking.
- Put credentials in the `Dockerfile`, the CLI script or `compose.yaml`; they come from `.env` only.
