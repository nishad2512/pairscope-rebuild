# PairScope

PairScope is a collaborative coding workspace for technical interviews and pair debugging. Its longer-term goal is to let participants work through code together, debug live, and replay a session so an interviewer or team can review how a problem was solved.

## Current state

This README describes the merged `dev` baseline (`ae0add7`).

- **Accounts and authentication** — registration, sign-in, refresh, sign-out, separate admin sign-in, and admin user management.
- **Session API and workspace** — create, list, inspect, update and delete sessions through the API. The UI supports listing, creation, details and editing.
- **Organization API and workspace** — organization CRUD, owner membership on creation, and a profile-menu switcher between organizations and the personal workspace. Organization selection changes the UI and filters the visible sessions by organization.

The merged session listing is scoped to the creator. Shared organization-wide listings, invitation redemption and email delivery are work in progress under PS-9. Live collaboration, debugging, replay and a complete tenant-isolation model are future work.

## Architecture

The React and TypeScript frontend uses Axios, Zustand and the API Gateway. The gateway exposes `/api` on port 3000 and forwards HTTP requests to the backend services.

| Service | Responsibility |
| --- | --- |
| API Gateway | Routing, account-token validation and Redis-backed revocation checks. |
| User Service | Accounts, authentication and admin user management. |
| Session Service | Session lifecycle, participants and session access checks. |
| Organization Service | Organizations, ownership and membership. |

Each domain service owns a separate PostgreSQL database. Docker Compose provides PostgreSQL and Redis. The services use repositories, Zod validators, dependency injection and transaction boundaries for domain writes. See the [decision log](docs/DECISIONS.md) for the rationale and open design questions.

## Local development

Prerequisites include Node.js 22 (22.12 or newer), npm, Docker with Compose, and the Doppler CLI. Run commands from the repository root.

1. Install and authenticate with Doppler, then select the project's development configuration using `doppler login` and `doppler setup`. The [Doppler template](doppler-template.yaml) contains variable names only. Keep actual credentials and connection strings in Doppler.

2. Configure `USER_DB_URL`, `SESSION_DB_URL` and `ORG_DB_URL` to point to **three separate databases**, even when using the same PostgreSQL server. Inside Compose the database hostname is `postgres`. Use the configured PostgreSQL credentials and database names in each URL. Set the backend service URLs using Docker service hostnames (`user-service:3001`, `session-service:3002`, and `org-service:3003`) with their HTTP scheme.

3. Start the shared infrastructure.

   ```sh
   doppler run -- docker compose up -d postgres redis
   ```

   On a fresh PostgreSQL volume, create the three databases once. Open PostgreSQL with the configured admin account.

   ```sh
   doppler run -- sh -c 'docker compose exec postgres psql -U "$POSTGRES_USER" -d postgres'
   ```

   In `psql`, create the databases named in your three Doppler URLs. The following commands use illustrative database names.

   ```sql
   CREATE DATABASE pairscope_user;
   CREATE DATABASE pairscope_session;
   CREATE DATABASE pairscope_org;
   ```

4. Build the backend images, then run the database migrations before serving requests.

   ```sh
   doppler run -- docker compose build
   doppler run -- docker compose run --rm --no-deps user-service npm run db:migrate
   doppler run -- docker compose run --rm --no-deps session-service npm run db:migrate
   doppler run -- docker compose run --rm --no-deps org-service npm run db:migrate
   doppler run -- docker compose up -d
   ```

5. Start the frontend in a separate terminal.

   ```sh
   npm --prefix frontend ci
   npm --prefix frontend run dev
   ```

   Open `http://localhost:5173`. Vite proxies API requests to the gateway at `http://127.0.0.1:3000`.

## Checks

Install each package's locked dependencies before running the available scripts.

```sh
npm --prefix services/api-gateway ci
npm --prefix services/api-gateway run build

for service in user-service session-service org-service; do
  npm --prefix "services/$service" ci
  npm --prefix "services/$service" run lint
  npm --prefix "services/$service" test
done

npm --prefix frontend ci
npm --prefix frontend run build
```

## Demo path

1. Sign up or sign in at `/login` and open the session workspace.
2. Create a session, review its details, and edit its title or language.
3. Open the profile menu, create an organization, and switch to its workspace. Create an organization-scoped session and switch back to personal.
4. For an admin demo, run `bash scripts/create-admin.sh` ([script](scripts/create-admin.sh)) after migrating User Service, then use `/admin/login` to open user management.
