# Local backend with Doppler

Run all Compose commands from the repository root through `doppler run --`.
Required Doppler secrets: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `DATABASE_URL`,
`ACCESS_SECRET`, and `REFRESH_SECRET`.

`DATABASE_URL` must point at the Compose hostname `postgres` and an existing database
(e.g. `/user` for the current local volume). Compose maps it to `USER_DB_URL`.
The gateway uses the internal URL `http://user-service:3001` directly; the Doppler
`USER_SERVICE_URL` secret is not needed for Compose. For running the gateway outside
Docker, set that secret to a valid reachable URL without literal wrapping quotes.

```sh
doppler run -- docker compose build
doppler run -- docker compose up -d postgres
doppler run -- docker compose run --rm user-service npm run db:migrate
doppler run -- docker compose up -d
```

Migrations are versioned in `services/user-service/drizzle`. Run them before starting
updated services; the migration journal makes repeated runs safe. New model changes:
run `npm run db:generate` inside `services/user-service`, commit the generated SQL
and metadata, rebuild, and run the migration command above.

The existing database volume is preserved. On a fresh volume PostgreSQL creates a
database named after `POSTGRES_USER` by default; provision the database specified in
`DATABASE_URL` before running migrations if it has a different name.

For logs: `doppler run -- docker compose logs --tail=100 api-gateway user-service`.
