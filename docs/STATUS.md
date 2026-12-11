# Status: Hired

How to use this file (agents and humans):

- Read it at the start of every task. Update it at the end: tick what is done, move items between sections, add one-line notes.
- Keep it under about 60 lines. Delete notes older than a week; git history keeps the details.
- Items marked (human) are done by the team by hand. Agents do not do them.

## In progress

- (none)

## Next, in order

1. Frontend auth: `api.js`, `authService.js`, `AuthContext`, `useAuth`, `ProtectedRoute`, layouts, Login, Register, routes.
2. Backend applications CRUD: `JobApplication`, `JobStatus`, `JobApplicationDAO`, `JobApplicationService`, `JobApplicationServlet`.
3. Frontend: Dashboard (list, status filter, counts, `StatusBadge`) and `ApplicationForm` (create and edit).
4. Logo component. Blocked: needs the outlined SVG files in `branding/`.
5. README: setup and run instructions.

## Done

- [x] MVP folder structure committed.
- [x] Frontend scaffold: Vite + React, Tailwind v4, shadcn init (Base UI, `base-vega`), lucide-react, react-router-dom, font packages.
- [x] Backend `pom.xml`: WAR, Jakarta EE 11 API, wildfly-maven-plugin. `mvn clean package` builds `hired.war`.
- [x] (human) WildFly 42 installed, JDK 25.
- [x] (human) WildFly: MySQL driver module `com.mysql` and `HiredDS` datasource; connection test succeeds.
- [x] Brand guidelines: `branding/BRAND.md`.
- [x] Agent rules and docs: `AGENTS.md` files, `docs/`.
- [x] Database: `hired.sql` schema and `sample_data.sql` (demo user + 5 applications); load cleanly in the Docker MySQL 9.7 (`compose.yaml`).
- [x] Brand tokens: colors, fonts and radius from `BRAND.md` in `src/index.css`; fonts imported in `src/main.jsx`.
- [x] Vite dev proxy: `/api` -> WildFly `/hired`, with `cookiePathRewrite`.
- [x] Backend auth: register, login, logout, me; `AuthenticationFilter`; session config in `web.xml`. `PasswordUtilTest` checks the sample hash.

## Known issues

- `npm run lint` fails on shadcn's generated `src/components/ui/button.jsx` (`react-refresh/only-export-components`, it exports `buttonVariants`). Build is fine. Fix: ignore that rule for `src/components/ui/` in the ESLint config (needs team OK).

## Notes

- 2026-12-11: sample data login is `demo@hired.test` / `demo1234`.
- 2026-12-11: backend auth tested with curl on WildFly, directly and through the Vite proxy (cookie path rewrite works).
