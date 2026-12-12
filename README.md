<p align="center">
  <img src="frontend/public/og-image.png" alt="Hired: track every job application in one place." width="600">
</p>

# Hired

Hired is a job application tracker. You create an account, log in, and keep track of every job you applied for: company, position, link to the posting, status, date and notes. The dashboard shows all your applications, lets you filter them by status and counts how many are in each status.

It is a university Java Enterprise Edition course project.

## Features

- Register, log in and log out (session-based, the session cookie is HttpOnly).
- Add, view, edit and delete your own job applications. You only ever see your own data.
- Dashboard with a status filter (Applied, Interview, Offer, Rejected) and a count per status.

## Tech stack

| Layer    | Technology                                                                                  |
| -------- | ------------------------------------------------------------------------------------------- |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4, shadcn/ui (Base UI), lucide-react         |
| Backend  | Java (release 21, runs on JDK 25), Jakarta EE 11: Servlets, Filters, CDI, JDBC, JSON-B       |
| Server   | WildFly 42, in Docker                                                                       |
| Database | MySQL 9.7, in Docker                                                                        |

## Requirements

- [Docker](https://docs.docker.com/get-docker/) with Docker Compose. It runs MySQL and WildFly and builds the backend, so you do not need Java, Maven or WildFly installed.
- [Node.js](https://nodejs.org/) 22 or newer, for the frontend.

## Getting started

Run these from the repository root unless a step says otherwise.

1. **Create your `.env` file** with the database credentials. It is gitignored; never commit it.

   ```bash
   cp .env.example .env
   ```

   Then open `.env` and change both passwords. For AI import, also paste a free Google AI Studio key into `GEMINI_API_KEY` (optional: without it, everything else works).

2. **Start the database and the backend.** The first run downloads the images and builds the backend, which takes a few minutes. Later runs are much faster.

   ```bash
   docker compose up -d --build
   ```

   MySQL starts first and loads `database/hired.sql` and `database/sample_data.sql`. WildFly starts once MySQL is ready and deploys the backend. The API is then at `http://localhost:8080/hired/api`.

3. **Start the frontend** (in a second terminal):

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **Open <http://localhost:5173>** and log in with the sample account, or register a new one:

   | Email             | Password   |
   | ----------------- | ---------- |
   | `demo@hired.test` | `demo1234` |

The Vite dev server forwards every `/api` request to WildFly, so the frontend and backend behave like one site.

## Everyday commands

| What                                       | Command                                              |
| ------------------------------------------ | ---------------------------------------------------- |
| Start everything                           | `docker compose up -d`                               |
| Rebuild and redeploy after a backend change | `docker compose up -d --build wildfly`              |
| Backend (WildFly) log                      | `docker compose logs -f wildfly`                     |
| MySQL shell                                | `docker compose exec mysql mysql -u hired -p hired`  |
| Stop everything (data is kept)             | `docker compose down`                                |
| Reset the database to the sample data      | `docker compose down -v`, then `docker compose up -d` |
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
branding/         logo files and BRAND.md (colors, fonts, logo rules)
docs/             API.md (API contract), DECISIONS.md, STATUS.md
compose.yaml      MySQL and WildFly services
```

The backend follows one flow for every request: `AuthenticationFilter` → Servlet → Service → DAO → MySQL. Every query on job applications is limited to the logged-in user's id, which is taken from the session.

## API

All endpoints are under `http://localhost:8080/hired/api` and send and receive JSON. Everything except register and login needs a logged-in session. The full contract, with request and response bodies, is in [`docs/API.md`](docs/API.md).

| Method | Path                     | Description                                       |
| ------ | ------------------------ | ------------------------------------------------- |
| POST   | `/auth/register`         | Create an account and log in                      |
| POST   | `/auth/login`            | Log in                                            |
| POST   | `/auth/logout`           | Log out                                           |
| GET    | `/auth/me`               | The logged-in user                                |
| GET    | `/applications`          | Your applications, optional `?status=INTERVIEW`   |
| GET    | `/applications/{id}`     | One application                                   |
| POST   | `/applications`          | Add an application                                |
| PUT    | `/applications/{id}`     | Replace an application                            |
| DELETE | `/applications/{id}`     | Delete an application                             |

## Troubleshooting

- **"Something went wrong" on every page after pulling (database created before 2026-12-13).** Your database is missing newer tables or columns. Keep your data by running each script in `database/migrations/` that you have not run yet, in order, for example `docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" hired' < database/migrations/002_archived_at.sql`, or start over with `docker compose down -v` and `docker compose up -d` (deletes all data).
- **Port 3306, 8080 or 5173 is already in use.** Another MySQL, WildFly or dev server is running. Stop it, or check with `docker compose ps` whether the containers are already up.
- **The page shows "Cannot reach the server".** The backend is not running or still starting. Check `docker compose ps` and `docker compose logs -f wildfly`; it is ready once the log says `Deployed "hired.war"`.
- **Every request fails after changing the passwords in `.env`.** MySQL only reads the credentials and runs the SQL scripts when its data volume is empty, so the old password is still active and the backend cannot connect. Run `docker compose down -v` and `docker compose up -d` to start over (this deletes all data).
- **A backend change does not show up.** Rebuild it: `docker compose up -d --build wildfly`.
