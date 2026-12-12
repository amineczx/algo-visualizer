# Algo Visualizer

[![Backend CI](../../actions/workflows/backend.yml/badge.svg)](../../actions/workflows/backend.yml)
[![Frontend CI](../../actions/workflows/frontend.yml/badge.svg)](../../actions/workflows/frontend.yml)

An educational algorithm simulator: watch sorting algorithms and Dijkstra's shortest path run step by
step, compare their cost on your own inputs, test yourself with quizzes and track your progress.

The repository contains a **REST API** (Spring Boot 3, PostgreSQL) in `backend/` and an **Angular
single-page application** in `frontend/`.

## Screenshots

| Sorting visualizer | Dijkstra on a maze |
|---|---|
| ![Sorting visualizer, part-way through a bubble sort](docs/screenshots/sorting.png) | ![Shortest path found through a maze](docs/screenshots/dijkstra.png) |

| Progress and badges | Statistics |
|---|---|
| ![Progress dashboard of the demo account](docs/screenshots/progress.png) | ![Average comparisons by array size for each sort](docs/screenshots/stats.png) |

## Features

- **Algorithm catalogue**: Bubble, Selection, Insertion, Merge and Quick Sort, plus Dijkstra on a grid,
  with their time and space complexities and stability.
- **Scenarios**: save your own inputs (arrays of 5-200 values, grids up to 50x50 with walls and
  weighted cells), keep them private or share them publicly.
- **Runs and statistics**: each execution's metrics (comparisons, swaps, visited nodes, duration) are
  recorded, even for visitors, and aggregated by input size in SQL.
- **Quizzes**: complexity, stability and "what is the next step?" questions, corrected server-side with
  an explanation for each answer.
- **Progress**: an algorithm is completed after 3 runs and a quiz passed with at least 80 %.
- **Leaderboard**: weekly, monthly and all-time top 20, without exposing emails.
- **Administration**: quiz authoring and account management for the `ADMIN` role.

## Tech stack

| Concern | Choice |
|---|---|
| Language / framework | Java 21, Spring Boot 3.5 (Web, Data JPA, Security, Validation, Actuator) |
| Database | PostgreSQL 16, schema versioned with Flyway |
| Authentication | JWT access token (15 min) + rotating refresh token stored hashed in the database |
| Mapping | MapStruct (DTOs), Lombok on entities only |
| API documentation | springdoc-openapi (Swagger UI) |
| Tests | JUnit 5, Mockito, Testcontainers (real PostgreSQL), MockMvc |
| Delivery | Multi-stage Dockerfile, docker-compose, GitHub Actions |

## Architecture

```mermaid
flowchart LR
    client["Angular SPA<br/>(nginx)"] -- "JSON + Bearer JWT" --> api
    subgraph api["Spring Boot API"]
        direction TB
        sec["Security filters<br/>CORS · rate limit · JWT"] --> ctrl["Controllers"] --> svc["Services<br/>(transactions)"] --> repo["Repositories<br/>JPA · JdbcClient"]
    end
    repo --> db[("PostgreSQL 16<br/>Flyway")]
```

The code is organised by feature (`auth`, `user`, `algorithm`, `scenario`, `run`, `quiz`, `progress`,
`leaderboard`, `admin`, `common`). See [docs/architecture.md](docs/architecture.md) for the layers and
the entity-relationship diagram, and [docs/flows.md](docs/flows.md) for the sequence diagrams of
register, login, token refresh, run → progress and quiz → progress.

## Getting started

Requirements: Docker (with Docker Compose v2).

```bash
cp .env.example .env          # then set your own secrets (JWT_SECRET, passwords)
docker compose up -d --build  # PostgreSQL + API + web app, migrations and demo data applied at startup
```

Then open **the application: <http://localhost:4200>** (nginx serves the SPA and proxies `/api` to the API).

Then open **Swagger UI: <http://localhost:8080/swagger-ui.html>**. Click *Authorize* and paste the
`accessToken` returned by `POST /api/auth/login`.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| User (with some progress) | `demo@algovisualizer.dev` | `demo1234` |
| Administrator | value of `ADMIN_EMAIL` in `.env` | value of `ADMIN_PASSWORD` in `.env` |

The demo user, 18 quizzes (3 per algorithm), public scenarios and sample runs are loaded by the
`dev` profile only. The administrator is created at startup if `ADMIN_EMAIL` is set and unknown.

### Running the API from the sources

```bash
docker compose up -d postgres   # database only
cd backend
./mvnw spring-boot:run          # dev profile, reads ../.env
```

Optional pgAdmin: `docker compose --profile tools up -d`, then <http://localhost:5050>.

### Tests

```bash
cd backend
./mvnw test     # unit + integration tests; Testcontainers needs a running Docker daemon
```

### Trying the API

[docs/api.http](docs/api.http) contains every endpoint, ready to run with the VS Code
[REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client) extension.

## API overview

| Area | Endpoints | Access |
|---|---|---|
| Auth | `POST /api/auth/register`, `/login`, `/refresh`, `/logout`, `GET /api/auth/me` | public / user |
| Profile | `PATCH /api/users/me`, `PUT /api/users/me/password`, `DELETE /api/users/me` | user |
| Catalogue | `GET /api/algorithms`, `GET /api/algorithms/{code}` | public |
| Scenarios | `GET /api/scenarios/public`, CRUD on `/api/scenarios` | public / owner |
| Runs | `POST /api/runs`, `GET /api/runs/me`, `GET /api/stats/algorithms` | public / user |
| Quizzes | `GET /api/quizzes`, `GET /api/quizzes/{id}`, `POST /api/quizzes/{id}/attempts`, `GET /api/quizzes/attempts/me` | public / user |
| Progress | `GET /api/progress/me` | user |
| Leaderboard | `GET /api/leaderboard?period=WEEK\|MONTH\|ALL` | public |
| Admin | `/api/admin/quizzes`, `/api/admin/questions`, `/api/admin/choices`, `/api/admin/users` | admin |

Conventions:

- Lists are paginated (`page`, `size` up to 50, `sort` limited to an allow-list per endpoint).
- Errors follow [RFC 7807](https://www.rfc-editor.org/rfc/rfc7807) (`application/problem+json`), with
  an `errors` array of `{field, message}` for validation failures.
- `POST /api/auth/login` is limited to 5 attempts per minute per IP (`429` + `Retry-After`).

## Configuration

All secrets come from environment variables (see [.env.example](.env.example)); `.env` is ignored by Git.

| Variable | Purpose | Default |
|---|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | database credentials | required |
| `POSTGRES_PORT` | host port of PostgreSQL | `5433` |
| `JWT_SECRET` | HS256 signing key, at least 32 characters | required |
| `CORS_ALLOWED_ORIGINS` | comma-separated allowed origins | `http://localhost:4200` |
| `ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` | administrator created at startup | none (skipped) |
| `BACKEND_PORT` | host port of the API container | `8080` |

Spring profiles: `dev` (default, docker-compose database + demo data) and `test` (Testcontainers).

## Security notes

- Passwords hashed with BCrypt; an unknown email still triggers a BCrypt check, so response times do not reveal which emails are registered.
- Refresh tokens are random 256-bit values stored as SHA-256 hashes; each refresh rotates the token and
  replaying a used token revokes every session of the account.
- Changing the password or disabling an account revokes its refresh tokens.
- Sorting is restricted to an allow-list, so `sort=passwordHash` cannot be used to infer data.
- Actuator exposes only `health` and `info`; error responses never include stack traces.

## Frontend

| Concern | Choice |
|---|---|
| Framework | Angular 22: standalone components, signals, `@if`/`@for`, lazy routes, zoneless, OnPush |
| Algorithms | Pure TypeScript engine (`src/app/algorithms`): generators yielding steps, metrics computed by the engine, O(1) step back |
| Styling | SCSS + CSS variables, light/dark theme remembered, responsive, `prefers-reduced-motion` respected |
| Charts | Plain SVG grouped bar chart with tooltip and table view |
| Auth | Access token in memory, refresh token in `sessionStorage`, single shared refresh on 401, guards |
| Tests | Vitest unit tests (`npm run test:ci`), Playwright end-to-end (`npm run e2e`) |

Run it from the sources (API on 8080 required):

```bash
cd frontend
npm ci
npm start            # http://localhost:4200, /api proxied to http://localhost:8080
npm run test:ci      # unit tests
npm run e2e          # end-to-end; start the API with LOGIN_MAX_ATTEMPTS / APP_RATE_LIMIT_LOGIN_MAX_ATTEMPTS raised (e.g. 1000)
```
