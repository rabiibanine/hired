# Status: Hired

How to use this file (agents and humans):

- Read it at the start of every task. Update it at the end: tick what is done, move items between sections, add one-line notes.
- Keep it under about 60 lines. Delete notes older than a week; git history keeps the details.
- Items marked (human) are done by the team by hand. Agents do not do them.

## In progress

- (none)

## Next, in order

1. Vite: replace `vite.config.js` with the version in `frontend/AGENTS.md` (proxy + `import.meta.dirname`).
2. Database: write `database/hired.sql` from the data model in `docs/API.md`, plus `database/sample_data.sql`.
3. (human) WildFly: install the MySQL driver and create the `HiredDS` datasource.
4. Brand tokens: CSS variables and `@theme` tokens in `src/index.css` per `branding/BRAND.md`; import fonts in `src/main.jsx`.
5. Backend auth: `User`, `UserDAO`, `AuthService`, `PasswordUtil`, `JsonUtil`, `AuthServlet`, `AuthenticationFilter`, `web.xml` session config.
6. Frontend auth: `api.js`, `authService.js`, `AuthContext`, `useAuth`, `ProtectedRoute`, layouts, Login, Register, routes.
7. Backend applications CRUD: `JobApplication`, `JobStatus`, `JobApplicationDAO`, `JobApplicationService`, `JobApplicationServlet`.
8. Frontend: Dashboard (list, status filter, counts, `StatusBadge`) and `ApplicationForm` (create and edit).
9. Logo component. Blocked: needs the outlined SVG files in `branding/`.
10. README: setup and run instructions.

## Done

- [x] MVP folder structure committed.
- [x] Frontend scaffold: Vite + React, Tailwind v4, shadcn init (Base UI, `base-vega`), lucide-react, react-router-dom, font packages.
- [x] Backend `pom.xml`: WAR, Jakarta EE 11 API, wildfly-maven-plugin. `mvn clean package` builds `hired.war`.
- [x] (human) WildFly 42 installed, JDK 25.
- [x] Brand guidelines: `branding/BRAND.md`.
- [x] Agent rules and docs: `AGENTS.md` files, `docs/`.

## Known issues

- (none)

## Notes

- 2026-12-11: setup complete, implementation starts at step 1.
