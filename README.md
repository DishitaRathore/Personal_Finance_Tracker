# FinSight · Personal finance tracker

FinSight tracks income and expenses in Indian rupees. Choose a month or year to see savings, compare categories and investigate unusually large payments. Each flagged expense includes the historical sample size and the threshold used to flag it.

![FinSight showing September 2026 savings and the explanation for a concert expense](docs/dashboard.png)

[Local setup](#local-setup) · [Demo accounts](#demo-accounts) · [API](#api) · [Benchmark](docs/benchmark.md) · [Deployment](#deployment)

## Local setup

Use Node.js 24, npm, Git and Docker Compose v2 or later. On macOS, start Docker Desktop and run these commands from Terminal or the VS Code terminal. If you already cloned the project, start at `npm ci` in the repository root.

```sh
git clone https://github.com/DishitaRathore/Personal_Finance_Tracker.git
cd Personal_Finance_Tracker
npm ci
npm run setup
npm run db:up
npm run db:migrate
npm run db:seed
npm run db:seed-transactions
npm run dev
```

Open [FinSight](http://127.0.0.1:5173) and check [API health](http://127.0.0.1:4000/api/health). Both dependencies should say `ready`. Vite proxies `/api` to Express on port 4000. PostgreSQL uses host port 5433 and Redis uses 6380. Stop the web servers with Ctrl+C and run `npm run db:down` to stop Docker. The database volume persists.

Setup creates a private root `.env` once. Existing files are preserved. If an older file lacks the three demo password variables in [.env.example](.env.example), add a different random password of at least 12 characters for each before seeding. Use upper and lowercase letters and digits. Seeding skips existing accounts and datasets. Editing a password in the environment does not change an existing database password.

## Demo accounts

Open the local `.env` privately to find the generated passwords. For a hosted demo, use the credentials supplied separately by the owner. Use synthetic data only. An administrator can access all demo accounts.

| Role | Email | Password variable | Capabilities |
|---|---|---|---|
| Read-only | viewer@finsight.test | DEMO_VIEWER_PASSWORD | View own transactions, charts and insights |
| User | user@finsight.test | DEMO_USER_PASSWORD | Add, edit and delete own transactions |
| Admin | admin@finsight.test | DEMO_ADMIN_PASSWORD | Switch financial accounts, create users, change roles and deactivate accounts |

**Two-minute walkthrough**

1. Sign in as the viewer. Select September 2026 and expand **Why this stands out** under the ₹6,500 entertainment expense. The preceding six months contain 12 comparable expenses. Their middle half ranges from ₹744.50 to ₹1,008. The review threshold is ₹1,403.25.
2. Switch to the yearly view. Compare the expense trend, category pie chart and income versus expense bars. Toggle **Hide amounts** before sharing the screen.
3. Sign in as the regular user. Add a food expense, search for its note, edit it and verify the updated total. Delete the example when finished.
4. Sign in as the admin. Switch to the viewer account to inspect the same September figures. Return to the admin account before making personal changes.

## Architecture

```mermaid
flowchart LR
  Browser[React and Recharts] -->|JSON and bearer JWT| API[Express]
  API --> Security[Authentication, roles and validation]
  Security --> Services[Finance services]
  Services --> PG[(PostgreSQL)]
  Services --> Redis[(Redis)]
  PG -->|Account version on writes| Services
```

- **frontend/** uses React, Vite, Tailwind and React Router. Auth and theme contexts share state. Route-level lazy loading, memoized summaries, pagination and virtual scrolling bound rendering work.
- **backend/src/** separates routes, middleware, validators, controllers and services. PostgreSQL stores positive integer paise. The transaction kind determines cash flow. ₹350 is 35000 paise. Calendar dates use YYYY-MM-DD.
- **backend/sql/** holds ordered migrations. Transaction writes increment the owner's analytics version in the same database transaction. Future reads use the new cache key. Old results expire after 15 minutes. Categories expire after an hour.
- **Expense review** compares each expense with at least eight same-category expenses from that account in the previous six complete months. It flags amounts above Q3 + 1.5 × (Q3 − Q1) and shows the five largest excesses. Months with insufficient history are skipped. A flag invites review and does not establish fraud.
- **Security** uses Argon2id, Zod validation, parameterized SQL, React text escaping and Helmet. JWTs expire in one hour. The server checks current account status and role on protected requests. The browser keeps tokens in memory, so refreshing requires signing in again.

## API

Open [Swagger UI](http://127.0.0.1:4000/api/docs/) or [OpenAPI JSON](http://127.0.0.1:4000/api/openapi.json). In Swagger, execute `POST /auth/login`, copy the returned token and paste it into **Authorize** without a prefix. Swagger sends real requests. For an ordinary HTTP client, use `Authorization: Bearer <token>`.

| Route under /api | Methods | Access |
|---|---|---|
| /health | GET | Public readiness check |
| /auth/register, /auth/login | POST | Public, 5 combined attempts per IP per 15 minutes |
| /me, /categories | GET | Authenticated |
| /transactions, /transactions/{id} | GET, POST on collection, PUT and DELETE on item | 100 requests per account per hour, writes require user or admin |
| /analytics | GET | 50 requests per account per hour |
| /users, /users/{id}, /admin/statistics | GET, POST on users, PATCH on user by ID | Admin only |

Try `GET /api/analytics?period=month&year=2026&month=9` twice. Inspect `X-Cache` and `Server-Timing`. Only admins can supply `userId` to select another account. Rate limits are stored per server process. Use a shared limiter store before scaling horizontally.

## Tests and performance

Run these commands after seeding, with both Docker services running. The development server can be stopped.

```sh
npm test
npm run build
npm run benchmark
```

The 29 tests cover authentication, permissions, transaction ownership, filters, validation, financial calculations, anomaly detection, cache expiry settings, invalidation, rate limits, health and documentation. The finance suite uses an isolated PostgreSQL schema and private cache keys. Run tests only against a disposable development database with schema creation privileges. GitHub Actions repeats setup, tests and build on pushes and pull requests.

The [measured benchmark](docs/benchmark.md) records 673 synthetic transactions. In the included Linux run, mean yearly analytics latency was 12.56 ms on a Redis miss and 5.93 ms on a hit, a 52.8% reduction. The benchmark intentionally pairs misses and hits. Its 50% hit ratio is controlled. Running it again replaces the report with local results. The experiment measures local API calls and excludes internet latency.

## Deployment

The [Render Blueprint](render.yaml) defines one Node web service, PostgreSQL and a private Redis-compatible Key Value service. Express serves the compiled frontend and API from the same origin. The blueprint targets an isolated evaluation environment. Review plan availability, costs, sleep behaviour and database expiration before creating resources.

1. Push the complete project including `render.yaml` to GitHub. In Render select **New → Blueprint**, connect this repository and select the deployment branch.
2. Enter separate strong values for `DEMO_ADMIN_PASSWORD`, `DEMO_USER_PASSWORD` and `DEMO_VIEWER_PASSWORD`. Render generates the JWT secret and injects internal database and cache URLs. Do not upload the local `.env`.
3. Review and apply the blueprint. The start script applies the repeatable SQL files and seeds synthetic data when `SEED_DEMO=1`. On a private real-data service omit that flag and use a separate database. The one-hop proxy setting assumes a single trusted reverse proxy.
4. Copy the assigned HTTPS web service URL. Check `/api/health`, `/api/docs/`, direct navigation to `/login` and all three sign-ins. Share the verified URL and credentials privately with the reviewer. Retire the demo after evaluation.

For a local preview of the single-server build, stop Vite and Express, run `npm run build`, then run `SERVE_WEB=1 node --env-file=.env backend/src/server.js`. Open [port 4000](http://127.0.0.1:4000). In a hosted environment `npm start` reads injected variables and serves the web build when `NODE_ENV=production`. Run `npm run migrate` before first start if using a different hosting provider.
