# Jira Sprint Risk Dashboard

## Local development

Use Docker Compose with Docker Engine 29.10.2 and Node.js 26.15.1. The compose stack runs PostgreSQL 15, the Express API, and the Vite frontend. PostgreSQL and application ports bind to localhost only.

1. Copy `.env.example` to `.env`. The checked-in values are local-only placeholders; never reuse them outside local development.
2. Validate the compose configuration and start services:

   ```powershell
   docker compose config
   docker compose up --build -d
   ```

3. Apply the versioned schema and verify it:

   ```powershell
   docker compose exec backend npm run db:migrate
   docker compose exec backend npm test
   ```

   Re-running `db:migrate` is safe; `npm run db:rollback` rolls back the latest migration.

4. Open <http://localhost:5173>. The API health endpoint is <http://localhost:3000/health>.

The local database uses the named `postgres-data` volume. Do not remove that volume unless you intentionally want to delete local data. To stop the services without deleting data, run `docker compose down`.

## Application commands

From the repository root, `npm run install:all`, `npm run dev:frontend`, `npm run dev:backend`, `npm run lint`, `npm run build`, and `npm test` expose the application workflows. Frontend unit tests use Vitest and React Testing Library; browser smoke tests use Playwright with `npm run test:e2e --prefix frontend`.

Backend local commands read `backend/.env` when present. Compose supplies its own container connection URL. Copy `backend/.env.example` for host-based backend development and set a local PostgreSQL connection string.

## Jira and identity integration status

Only the local foundation tasks T009-T013 are approved for implementation. Jira board-specific work remains deferred until the Jira administrator supplies the board ID and exact `Blocked`/`Done` status names. Entra/Jira registration values are required before live provider validation; use mocked providers for local automated tests.