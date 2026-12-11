# Status: Hired

How to use this file (agents and humans):

- Read it at the start of every task. Update it at the end: tick what is done, move items between sections, add one-line notes.
- Keep it under about 60 lines. Delete notes older than a week; git history keeps the details.
- Items marked (human) are done by the team by hand. Agents do not do them.

## In progress

- (none)

## Next, in order

1. (human) WildFly: install the MySQL driver and create the `HiredDS` datasource.
2. Brand tokens: CSS variables and `@theme` tokens in `src/index.css` per `branding/BRAND.md`; import fonts in `src/main.jsx`.
3. Backend auth: `User`, `UserDAO`, `AuthService`, `PasswordUtil`, `JsonUtil`, `AuthServlet`, `AuthenticationFilter`, `web.xml` session config.
4. Frontend auth: `api.js`, `authService.js`, `AuthContext`, `useAuth`, `ProtectedRoute`, layouts, Login, Register, routes.
5. Backend applications CRUD: `JobApplication`, `JobStatus`, `JobApplicationDAO`, `JobApplicationService`, `JobApplicationServlet`.
6. Frontend: Dashboard (list, status filter, counts, `StatusBadge`) and `ApplicationForm` (create and edit).
7. Logo component. Blocked: needs the outlined SVG files in `branding/`.
8. README: setup and run instructions.

## Done

- [x] MVP folder structure committed.
- [x] Frontend scaffold: Vite + React, Tailwind v4, shadcn init (Base UI, `base-vega`), lucide-react, react-router-dom, font packages.
- [x] Backend `pom.xml`: WAR, Jakarta EE 11 API, wildfly-maven-plugin. `mvn clean package` builds `hired.war`.
- [x] (human) WildFly 42 installed, JDK 25.
- [x] Brand guidelines: `branding/BRAND.md`.
- [x] Agent rules and docs: `AGENTS.md` files, `docs/`.
- [x] Database: `hired.sql` schema and `sample_data.sql` (demo user + 5 applications); load cleanly in the Docker MySQL 9.7 (`compose.yaml`).
- [x] Vite dev proxy: `/api` -> WildFly `/hired`, with `cookiePathRewrite`.

## Known issues

- (none)

## Notes

- 2026-12-11: Vite proxy done; not yet tested against a running backend.
- 2026-12-11: sample data login is `demo@hired.test` / `demo1234`. Its hash uses standard Base64 (`java.util.Base64.getEncoder()`); `PasswordUtil` must match.
