# Status: Hired

How to use this file (agents and humans):

- Read it at the start of every task. Update it at the end: tick what is done, move items between sections, add one-line notes.
- Keep it under about 60 lines. Delete notes older than a week; git history keeps the details.
- Items marked (human) are done by the team by hand. Agents do not do them.

## In progress

- (none)

## Next, in order

1. Database: write `database/hired.sql` from the data model in `docs/API.md`, plus `database/sample_data.sql`.
2. (human) WildFly: install the MySQL driver and create the `HiredDS` datasource.
3. Brand tokens: CSS variables and `@theme` tokens in `src/index.css` per `branding/BRAND.md`; import fonts in `src/main.jsx`.
4. Backend auth: `User`, `UserDAO`, `AuthService`, `PasswordUtil`, `JsonUtil`, `AuthServlet`, `AuthenticationFilter`, `web.xml` session config.
5. Frontend auth: `api.js`, `authService.js`, `AuthContext`, `useAuth`, `ProtectedRoute`, layouts, Login, Register, routes.
6. Backend applications CRUD: `JobApplication`, `JobStatus`, `JobApplicationDAO`, `JobApplicationService`, `JobApplicationServlet`.
7. Frontend: Dashboard (list, status filter, counts, `StatusBadge`) and `ApplicationForm` (create and edit).
8. Logo component. Blocked: needs the outlined SVG files in `branding/`.
9. README: setup and run instructions.

## Done

- [x] MVP folder structure committed.
- [x] Frontend scaffold: Vite + React, Tailwind v4, shadcn init (Base UI, `base-vega`), lucide-react, react-router-dom, font packages.
- [x] Backend `pom.xml`: WAR, Jakarta EE 11 API, wildfly-maven-plugin. `mvn clean package` builds `hired.war`.
- [x] (human) WildFly 42 installed, JDK 25.
- [x] Brand guidelines: `branding/BRAND.md`.
- [x] Agent rules and docs: `AGENTS.md` files, `docs/`.
- [x] Vite dev proxy: `/api` -> WildFly `/hired`, with `cookiePathRewrite`.

## Known issues

- (none)

## Notes

- 2026-12-11: setup complete. Vite proxy done; `npm run build` passes. Proxy not yet tested against a running backend.
