# API contract: Hired (MVP)

The contract between `frontend/` and `backend/`. Change it here first, then in the code, in the same change.

## Basics

- Base path: `/api`. In development, Vite proxies it to `http://localhost:8080/hired/api`.
- JSON in and out, UTF-8.
- Authentication: session cookie set by the backend on login/register. All endpoints except login and register require it.
- Errors: `{"error": "Human-readable message"}` with the status codes below.

| Code | Meaning                                      |
| ---- | -------------------------------------------- |
| 200  | OK                                           |
| 201  | Created (body is the created object)         |
| 204  | No content                                   |
| 400  | Validation error                             |
| 401  | Not logged in, or wrong credentials on login |
| 404  | Not found, or not owned by the current user  |
| 405  | Method not allowed                           |
| 409  | Conflict (email already registered)          |
| 500  | Unexpected server error                      |

## Data model

### User

```json
{
  "id": 1,
  "email": "sara@example.com",
  "fullName": "Sara Alami",
  "avatarUrl": "/sara.jpg",
  "shareApplications": false,
  "jobInterests": ["Backend", "Java", "Internship"],
  "applicationsView": "BOARD",
  "upcomingView": "LIST",
  "calendarFeedActive": false,
  "createdAt": "2026-12-11T10:15:00"
}
```

The password hash is never included in any response. `shareApplications` is the Discover opt-in (default `false`). `jobInterests` are the kinds of jobs the user looks for (empty list when none), used by Discover. `calendarFeedActive` says whether a calendar subscription link exists (the link itself is never returned again). `applicationsView` is how the applications page shows the applications: `BOARD` (default) or `LIST`. `upcomingView` is how the Upcoming page shows interviews and follow-ups: `LIST` (default) or `CALENDAR`. `avatarUrl` is the path of a profile picture served by the frontend; it is left out when the user has none (only the sample data sets one, there is no upload).

### JobApplication

```json
{
  "id": 12,
  "company": "Acme",
  "position": "Junior Backend Developer",
  "jobUrl": "https://acme.example/jobs/123",
  "status": "INTERVIEW",
  "appliedDate": "2026-12-01",
  "interviewAt": "2026-12-15T14:30:00",
  "followUpDate": "2026-12-14",
  "notes": "Referral from a classmate",
  "createdAt": "2026-12-01T09:00:00",
  "updatedAt": "2026-12-05T14:30:00",
  "statusChangedAt": "2026-12-05T14:30:00",
  "archivedAt": null
}
```

`archivedAt` (read-only) is when the user archived the application, or `null` while it is active; it changes only through the archive endpoints below, and `PUT` keeps it as it is.

`statusChangedAt` (read-only) is when the current status was set: the latest status-history event. Clients never send it.

`status` is one of `APPLIED`, `INTERVIEW`, `OFFER`, `REJECTED`. `jobUrl`, `appliedDate`, `interviewAt`, `followUpDate` and `notes` may be `null`.

`interviewAt` is the next interview as local date and time, without a time zone. Responses include seconds (`2026-12-15T14:30:00`); requests may leave them out (`2026-12-15T14:30`), and they are dropped when saved.

### Database mapping

| Table              | Columns                                                                                                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`            | `id`, `email` (unique), `full_name`, `password_hash`, `share_applications`, `job_interests` (comma-separated), `applications_view` (`BOARD` or `LIST`), `upcoming_view` (`LIST` or `CALENDAR`), `calendar_token_hash` (SHA-256 hex, unique), `created_at` |
| `job_applications` | `id`, `user_id` (FK -> users, cascade delete), `company`, `position`, `job_url`, `status`, `applied_date`, `interview_at`, `follow_up_date`, `notes`, `archived_at`, `created_at`, `updated_at` |
| `application_events` | `id`, `application_id` (FK -> job_applications, cascade delete), `status`, `changed_at` |
| `mail_accounts` | `user_id` (PK, FK -> users, cascade delete), `imap_host`, `imap_port`, `use_ssl`, `username`, `password_encrypted` (AES-256-GCM, Base64), `uid_validity`, `last_uid`, `connected_at`, `last_checked_at`, `last_error` |
| `inbox_emails` | `id`, `user_id` (FK -> users, cascade delete), `message_id` (unique per user), `subject`, `received_at`, `application_id` (FK -> job_applications, cascade delete), `suggested_status`, `suggested_interview_at`, `suggested_follow_up_date`, `reason`, `state` |

`createdAt`, `updatedAt`, `statusChangedAt` and `changedAt` are server timestamps in UTC (no zone in the string); `appliedDate`, `interviewAt` and `followUpDate` are the user's own local values.

## Auth endpoints

### POST /api/auth/register

Body: `{ "email": "...", "password": "...", "fullName": "..." }`
Creates the user and logs them in. Response: `201` with User. Errors: `400`, `409`.

### POST /api/auth/login

Body: `{ "email": "...", "password": "..." }`
Response: `200` with User. Errors: `400`, `401` ("Invalid email or password").

### POST /api/auth/logout

Ends the session. Response: `204`.

### GET /api/auth/me

Response: `200` with the current User, or `401`.

### PUT /api/auth/password

Login required. Changes the password.

```json
{ "currentPassword": "old-password", "newPassword": "new-password" }
```

Response: `204`, and the session gets a new id (the old session cookie stops working).
Errors: `400` "Current password is required", "Current password is incorrect", "New password must be at least 8 characters" or "New password must be different from the current one".

### DELETE /api/auth/me

Login required. Deletes the account with all its applications and their history (database cascades), then ends the session.

```json
{ "password": "current-password" }
```

Response: `204`. Errors: `400` "Password is required" or "Password is incorrect".

### PUT /api/auth/sharing

Login required. Turns Discover sharing on or off: when on, the company, position and job link of the user's applications may appear on other users' Discover pages (anonymously, see `GET /api/discover`).

```json
{ "shareApplications": true }
```

Response: `200` with the updated User. Errors: `400` "shareApplications must be true or false".

### PUT /api/auth/interests

Login required. Replaces the kinds of jobs the user is looking for (asked on the welcome page after registering, editable in Account settings). Entries are trimmed, entries containing commas are split, empty entries and case-insensitive duplicates are dropped; `[]` clears them.

```json
{ "jobInterests": ["Backend", "Java", "Internship"] }
```

Response: `200` with the updated User. Errors: `400` "jobInterests must be a list of texts", "Each job interest must be at most 50 characters" or "Choose at most 10 job interests".

### PUT /api/auth/preferences

Saves display preferences on the account, so they follow the user to every page, reload and computer.

```json
{ "applicationsView": "LIST", "upcomingView": "CALENDAR" }
```

Send either field or both; a missing one keeps its saved value. Response: `200` with the updated User. Errors: `400` "Send applicationsView or upcomingView", "applicationsView must be BOARD or LIST" or "upcomingView must be LIST or CALENDAR".

## Application endpoints (login required)

All of these only ever see the current user's applications.

### GET /api/applications

Optional query: `?status=INTERVIEW`.
Response: `200` with an array of JobApplication, newest `appliedDate` first (then newest `createdAt`). Error: `400` for an unknown status.

### GET /api/applications/{id}

Response: `200` with JobApplication. Error: `404`.

### POST /api/applications

Body:

```json
{
  "company": "Acme",
  "position": "Junior Backend Developer",
  "jobUrl": "https://acme.example/jobs/123",
  "status": "APPLIED",
  "appliedDate": "2026-12-01",
  "interviewAt": "2026-12-15T14:30",
  "followUpDate": "",
  "notes": ""
}
```

`company` and `position` are required; `status` defaults to `APPLIED`. Optional fields may be left out, `null` or `""`.
Response: `201` with the created JobApplication. Error: `400`.

### PUT /api/applications/{id}

Full replacement, same body as POST. Response: `200` with the updated JobApplication. Errors: `400`, `404`.

### DELETE /api/applications/{id}

Response: `204`. Error: `404`.

### GET /api/applications/{id}/interview.ics

Downloads the interview as an iCalendar file (`text/calendar`, `Content-Disposition: attachment`): a 1-hour event in floating local time, titled "Interview: {position} at {company}", with the job link in the description.
Errors: `404` when the application does not exist, belongs to another user, or has no `interviewAt`.

### POST /api/applications/{id}/archive

Archives the application (sets `archivedAt` to now; archiving it again keeps the first date). Response: `200` with the application. Error: `404`.

### DELETE /api/applications/{id}/archive

Restores an archived application (`archivedAt` back to `null`). Response: `200` with the application. Error: `404`.

Archived applications are still returned by `GET /api/applications`; the frontend hides them from the dashboard list, Needs attention and Upcoming, and keeps them in Insights.

### GET /api/applications/export.csv

All the user's applications, archived ones included, as a CSV file (`text/csv; charset=UTF-8`, `Content-Disposition: attachment; filename="hired-applications.csv"`). Not JSON; the frontend opens it as a plain download link.

- UTF-8 with a byte order mark (so Excel shows accents), comma separated, CRLF line endings, fields with commas, quotes or line breaks in double quotes.
- Columns: Company, Position, Status, Applied date, Next interview (`YYYY-MM-DD HH:mm`), Follow up on, Job link, Notes, Archived on, Added on. Empty cells for missing values.
- A cell starting with `=`, `+`, `-` or `@` gets a leading `'` so spreadsheet apps do not run it as a formula.

Errors: `401`, `405` for other methods.

## Status history endpoint (login required)

The backend writes an event whenever an application is created and whenever its status changes, in the same transaction as the application. Editing other fields writes nothing. There is no endpoint to create, change or delete events; deleting an application deletes its events.

### GET /api/events

All events of the user's applications, oldest first. With `?applicationId=3`, only that application's events.

```json
[
  { "applicationId": 3, "status": "APPLIED", "changedAt": "2026-12-01T09:00:00" },
  { "applicationId": 3, "status": "INTERVIEW", "changedAt": "2026-12-09T15:20:00" }
]
```

Errors: `400` when `applicationId` is not a positive whole number; `404` when the application does not exist or belongs to another user.

## AI import endpoints (login required)

They call the AI provider chosen in `.env` on the server: Google Gemini or OpenRouter (`AI_PROVIDER`), optionally with the other one as fallback (`AI_FALLBACK`); keys and models are in `.env` too (see `.env.example`). Which provider answered does not change the request or response. They only return a suggestion: nothing is saved, and the pasted text or image is not stored or logged. The model's answer is checked with the same rules as manual input; invalid values come back as `null`.
Shared errors: `400` invalid input, `502` the AI provider failed or hit its free usage limit (after the fallback, if one is set) (message is shown to the user), `503` no API key on the server ("AI import is not configured on this server").

### POST /api/ai/parse-posting

Reads a job posting into a draft for the create form. Send exactly one of `text` or `imageBase64`.

```json
{ "text": "Globex is hiring a Backend Engineer...", "today": "2026-12-12" }
{ "imageBase64": "iVBORw0KGgo...", "mimeType": "image/png", "today": "2026-12-12" }
```

- `text`: at most 20,000 characters. `imageBase64`: plain Base64 (no `data:` prefix), at most about 4 MB; `mimeType` is `image/png`, `image/jpeg` or `image/webp`.
- `today` (optional): the user's local date, so "applied yesterday" resolves correctly. Defaults to the server date.

Response `200`, every field may be `null`:

```json
{ "company": "Globex Corporation", "position": "Backend Engineer", "jobUrl": "https://globex.example/careers/2",
  "appliedDate": "2026-12-11", "notes": "Remote, 25-30k MAD/month, apply before Jan 15" }
```

Error: `400` "Could not find a job posting in this input" when neither company nor position was found.

### POST /api/ai/suggest-status

Reads an email about one application and suggests changes for the edit form.

```json
{ "applicationId": 3, "text": "We would like to invite you to an interview on Dec 17 at 2:30 PM...", "today": "2026-12-12" }
```

Response `200`. A `null` field means "no change suggested"; `reason` is one sentence for the user:

```json
{ "status": "INTERVIEW", "interviewAt": "2026-12-17T14:30:00", "followUpDate": "2026-12-14",
  "reason": "You received an invitation to a technical interview on December 17." }
```

Errors: `404` when the application does not exist or belongs to another user; `400` for a missing text or an `applicationId` that is not a positive whole number.

### POST /api/ai/classify

Smart paste: works out whether pasted text or a dropped screenshot is a job posting, an email about one of the user's applications, or neither. Same body as `parse-posting` (exactly one of `text` or `imageBase64`, same limits). The user's active (not archived) applications are listed in the prompt so an email can be matched to one of them.

Response `200`, always with all four fields:

```json
{ "kind": "POSTING", "drafts": [{ "company": "Hooli", "position": "Junior Data Engineer", "jobUrl": "https://hooli.example/jobs/88",
  "appliedDate": null, "notes": "Berlin (hybrid). Python, SQL. Apply by Jan 10." }], "applicationId": null, "suggestion": null }

{ "kind": "EMAIL", "drafts": [], "applicationId": 1,
  "suggestion": { "status": "OFFER", "interviewAt": null, "followUpDate": "2026-12-19", "reason": "Acme made an offer..." } }

{ "kind": "OTHER", "drafts": [], "applicationId": null, "suggestion": null }
```

- `POSTING`: `drafts` has one entry per job found (at most 10, e.g. a screenshot of a job board), each like the `parse-posting` response.
- `EMAIL`: `applicationId` is one of the user's own applications, or `null` when none matches (an id from the model that is not the user's is dropped). `suggestion` is like the `suggest-status` response, or `null`.
- `OTHER`: anything else, also when no usable posting was found.

Nothing is saved. Errors: the same as `parse-posting`.

### POST /api/ai/draft-follow-up

Writes a short follow-up email for one of the user's applications. The purpose follows its status: APPLIED asks about the application, INTERVIEW confirms or thanks and asks about next steps, OFFER asks about the offer without accepting, REJECTED asks for feedback. The prompt gets the application's facts, its notes and the user's full name.

```json
{ "applicationId": 1, "today": "2026-12-12" }
```

Response `200`. Nothing is sent or saved; the user edits, copies or opens it in their email app.

```json
{ "subject": "Junior Backend Developer Application - Demo User",
  "body": "Dear Acme Hiring Team,\n\nI am writing to follow up on my application..." }
```

Errors: `404` when the application does not exist or belongs to another user; `400` for an `applicationId` that is not a positive whole number.

## Calendar subscription

A calendar app cannot log in, so the feed URL carries a secret instead of a session: 32 random bytes, URL-safe Base64 (43 characters). The server stores only its SHA-256 hash, so the full link is shown once, when it is created.

### POST /api/calendar/link

Login required. Creates a new feed link; an older link stops working at once. No body.

Response `201`. The URL points at WildFly directly, built from the address the request came to.

```json
{ "url": "http://localhost:8080/hired/api/calendar/k3J9xQ...43 characters....ics" }
```

### DELETE /api/calendar/link

Login required. Turns the feed off: every link stops working. Response `204`.

### GET /api/calendar/{secret}.ics

No session needed (`AuthenticationFilter` lets exactly this path through). Response `200`, `text/calendar`, `Cache-Control: no-store`: a calendar named "Hired" with every interview (one hour, floating local time) and every follow-up date (all day, shown as free) of the user's non-archived applications. Stable UIDs (`application-{id}-interview@hired`, `application-{id}-follow-up@hired`), so a refresh updates events instead of duplicating them. Company, position and job link only, never notes. Asks clients to refresh every 15 minutes (`REFRESH-INTERVAL`, `X-PUBLISHED-TTL`); Google Calendar ignores this and refreshes on its own schedule.

Errors: `404` "Calendar not found" for a malformed, reset or removed link (the same answer for all three).

## Email sync (login required)

A user connects their own mailbox over IMAP (`/api/mailbox`). Every `MAIL_POLL_SECONDS` (default 3600) the server reads the emails that arrived since the last check (by IMAP UID, read-only and with peek, so nothing is marked read), skips every email that does not name one of the user's companies (not stored, not sent to the AI), and runs the rest through the same AI as smart paste (`/api/ai/classify`). Only the subject and the suggested change are stored (`inbox_emails`), never the email body. Nothing changes in an application until the user applies a suggestion.

MailAccount (the password, encrypted with AES-256-GCM in `mail_accounts`, is never returned):

```json
{ "imapHost": "imap.gmail.com", "imapPort": 993, "useSsl": true, "username": "me@gmail.com",
  "connectedAt": "2026-12-13T00:02:27", "lastCheckedAt": "2026-12-13T01:02:27", "lastError": null }
```

`lastError`: the last check's error for the user (for example a revoked app password), `null` when it worked.

### GET /api/mailbox

Response `200`: `{ "mailbox": MailAccount or null, "available": true, "testServer": "mail:3143" }`. `available` is `false` when the server has no `MAIL_ENCRYPTION_KEY`; `testServer` is the local test mail server (`host:port`, from `MAIL_TEST_SERVER`) or `null`.

### PUT /api/mailbox

Request: `{ "host": "imap.gmail.com", "port": 993, "email": "me@gmail.com", "password": "app password" }`. Logs in once to test it, then stores the mailbox (replacing a connected one). Only emails that arrive afterwards are read. Response `200` with the MailAccount.

Rules: `host` a host name (letters, digits, dots, dashes); `port` must be 993 (IMAP over SSL, the certificate is checked), except exactly the `MAIL_TEST_SERVER` host and port, which is used without SSL; `email` required, max 255; `password` required, max 500.

Errors: `400` with the validation message, "The mail server did not accept this email address and password. For Gmail, use an app password." or "Could not reach the mail server. Check the server name and port."; `503` "Email sync is not set up on this server.".

### DELETE /api/mailbox

Disconnects (the stored password is deleted). Suggestions already made stay. Response `204`. Errors: `404` "No mailbox is connected".

InboxEmail:

```json
{
  "id": 1,
  "subject": "Interview invitation - Java Developer Intern",
  "receivedAt": "2026-12-13T00:02:52",
  "applicationId": 2,
  "company": "Globex",
  "position": "Java Developer Intern",
  "currentStatus": "APPLIED",
  "suggestion": { "status": "INTERVIEW", "interviewAt": "2026-12-18T11:00:00", "followUpDate": null,
                  "reason": "Invited to an interview with Globex on December 18, 2026 at 11:00." },
  "state": "PENDING"
}
```

`suggestion` holds only what would change (fields that equal the application's current values are `null`). `state`: `PENDING`, `APPLIED`, `DISMISSED`, or `IGNORED` (names a company but is not about one of the user's applications, or brings nothing new). `company`, `position` and `currentStatus` are read from the application when it is requested.

### GET /api/inbox

Response `200`: `{ "connected": true, "lastCheckedAt": "...", "lastError": null, "pending": [InboxEmail, ...], "recent": [InboxEmail, ...] }`. `pending` oldest first; `recent` the 5 latest handled emails, newest first. With no mailbox connected, `connected` is `false` (the dashboard then links to Account settings).

### POST /api/inbox/check

Reads the user's mailbox now, then answers like `GET /api/inbox` plus `"aiBusy": true|false` (also when no mailbox is connected). Can take 10-30 seconds per matching email (one AI call each). If the AI fails, it is tried once more after 3 seconds; if it fails again, the check stops at that email (it is read again at the next check) and `aiBusy` is `true`. Errors: `503` with the reason (mail server unreachable, login no longer accepted, password can no longer be decrypted), also saved as `lastError`.

### POST /api/inbox/{id}/apply

Saves the suggested change through the normal application update (validation and status history included) and marks the email applied. Response `200` with the updated JobApplication. Errors: `404` "Suggestion not found" (not the user's, already handled, or its application is gone).

### POST /api/inbox/{id}/dismiss

Response `204`. Errors: `404` "Suggestion not found".

## Discover endpoint (login required)

### GET /api/discover
### GET /api/discover?q=java intern

Jobs other users track, ranked for the logged-in user, best first (at most 20). The user does not need to share to see the feed.

Which jobs: applications of other users who share (`share_applications`), added (applied date, else created date) in the last 60 days, grouped by company and position (trimmed, case ignored), tracked by at least 2 different users, at companies the logged-in user does not track yet. Only company, position, job link and counts leave the server; never notes, dates, statuses of one person or who applied.

`score` (0 to 100) = 0.6 × title similarity (share of the job title's words found in the user's profile: their own job titles plus their job interests; a few synonyms count as one word, e.g. internship = intern, dev = developer) + 0.25 × company responsiveness (half the share of applicants who got an answer, half the speed: median days to the first answer, 7 days or less = 1, 30 or more = 0; a company with fewer than 2 sharing users is a neutral 0.5) + 0.15 × freshness (1 today, 0 after 60 days). Ties: more trackers, then newer.

Search (`q`, optional, at most 100 characters): only jobs where at least one search word starts a word of the company or position ("dev" finds "Developer"). `searchMatch` (0 to 100) is the share of search words found; results are sorted by `searchMatch`, then `score`. Without `q`, `searchMatch` is 0. Error: `400` "Search must be at most 100 characters".

```json
[
  {
    "company": "Stark Industries",
    "position": "Junior Java Developer",
    "jobUrl": "https://stark.example/jobs/java-junior",
    "trackers": 3,
    "daysSinceAdded": 3,
    "score": 95,
    "searchMatch": 0,
    "reasons": ["Like the jobs you applied for: junior, java, developer",
                "Stark Industries answered 2 of 3 applicants, typically in 5 days"]
  }
]
```

`jobUrl` is a link at least 2 of the sharing users saved for this job (the most common one); `null` when no link has 2 users, so one user alone cannot choose the link everyone opens. An empty array when nothing qualifies.

## Not in the MVP

- Dashboard counts per status, the "Needs attention" list and search are computed in the frontend from `GET /api/applications`. There is no stats or search endpoint.

## Changelog

- 2026-12-11: initial MVP contract.
- 2026-12-11: `interviewAt` and `followUpDate` on JobApplication; `GET /api/applications/{id}/interview.ics`.
- 2026-12-13: `POST /api/ai/parse-posting` and `POST /api/ai/suggest-status`.
- 2026-12-13: status history: `application_events` table, `GET /api/events`, `statusChangedAt` on JobApplication.
- 2026-12-13: `POST /api/ai/draft-follow-up`.
- 2026-12-13: `POST /api/ai/classify` (smart paste).
- 2026-12-13: `GET /api/applications/export.csv`.
- 2026-12-13: `PUT /api/auth/password` and `DELETE /api/auth/me`.
- 2026-12-13: Discover: `GET /api/discover` (with `?q=` search), `PUT /api/auth/sharing`, `PUT /api/auth/interests`, `shareApplications` and `jobInterests` on User.
- 2026-12-13: calendar subscription: `POST`/`DELETE /api/calendar/link`, `GET /api/calendar/{secret}.ics`, `calendarFeedActive` on User.
- 2026-12-13: email sync: `GET/PUT/DELETE /api/mailbox`, `GET /api/inbox`, `POST /api/inbox/check`, `POST /api/inbox/{id}/apply`, `POST /api/inbox/{id}/dismiss`.
- 2026-12-13: `PUT /api/auth/preferences`, `applicationsView` and `upcomingView` on User (saved on the account).
- 2026-12-13: Discover `jobUrl` only when 2+ sharing users saved the same link.
- 2026-12-13: optional `avatarUrl` on User (`users.avatar_url`, migration `007_avatar_url.sql`).
- 2026-12-13: archiving: `archivedAt` on JobApplication, `POST` and `DELETE /api/applications/{id}/archive`.
