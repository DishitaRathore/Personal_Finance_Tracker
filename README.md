# Personal finance tracker · Starting point

This is a local development scaffold. It verifies the connection from React through the Express API to PostgreSQL and Redis. It includes a starter schema, six categories, an API readiness route and two tests. All user-facing finance features, authentication, authorization, caching, quotas, documentation and deployment are milestones for you to implement. Replace this README with your project documentation as you go.

## First run on macOS

Install Node.js 24 with npm, Docker Desktop (with Compose v2), VS Code and Git. Open Docker Desktop and wait for it to start. Open this directory, the one containing compose.yaml, in VS Code. In Terminal → New Terminal run each command separately, stopping if one fails.

```bash
node -v
docker compose version
docker info
npm ci
npm run setup
npm run db:up
npm run db:migrate
npm test
npm run build
npm run dev
```

Open the local address Vite prints (port 5173). You should see “Ready to build.” and two ready indicators. The React client uses the Vite development proxy for /api to reach Express on port 4000. From a second terminal you can check both layers with `curl -fsS http://127.0.0.1:5173/api/health`. Local PostgreSQL uses 5433 and Redis 6380. The host bindings are local only.

## Next session

Run `npm run db:up`, then `npm run dev`. Stop the dev server with Control-C. Run `npm run db:down` to stop the containers. The PostgreSQL volume is retained. Never delete the volume to fix a connection issue without first backing up any data you need. The generated root .env contains the password for that volume. Keep it local. Setup does not replace existing files.

## Where to begin

- scripts/setup.mjs generates local configuration. The JWT secret is reserved for your authentication milestone.
- backend/sql/001_schema.sql creates tables and starter categories. Add new numbered scripts and update the migration command for future changes. Re-running the initial script does not modify existing columns.
- backend/src/app.js owns HTTP handling. backend/src/services.js creates the clients and backend/src/server.js starts the local listener.
- backend/test/health.test.js checks a real success path and a simulated failure. The integration test requires both containers and the schema.
- frontend/src/main.jsx is a temporary check page. Preserve the health endpoint when replacing this page.
- This uses npm workspaces. Run npm from the root and commit the root package-lock.json. Keep .env, node_modules and dist out of Git.

The development proxy, local binding and local Docker services are for your laptop. Follow the separate roadmap before deploying.
