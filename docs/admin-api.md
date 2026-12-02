# Admin API and token revocation

All routes below require `Authorization: Bearer <accessToken>`. The user service
verifies the signature, expiry, blacklist, current account status, and token version.
Admin authorization uses the current database role, not the role in a stale JWT.
The same checks apply to requests sent directly to the user service.

| Method | Gateway path | Behavior |
| --- | --- | --- |
| GET | `/api/admin/users?limit=20&offset=0` | Paginated users, limit 1–100 |
| GET | `/api/admin/users/:id` | User details |
| PATCH | `/api/admin/users/:id/status` | JSON `{ "isBlocked": true }` or `false` |
| POST | `/api/admin/users/:id/revoke-tokens` | Revoke all tokens for the user |
| POST | `/api/user/logout` | Blacklist the access JWT and revoke the supplied refresh cookie |

Admin responses exclude password hashes and token versions. Invalid IDs, pagination,
and status bodies return 400; missing authentication returns 401; non-admin access
returns 403; missing users return 404. Admin accounts cannot be blocked or have their
tokens revoked through these user-management operations, preventing accidental lockout.
No HTTP endpoint grants admin privileges. Signup always creates an ordinary user.

To bootstrap an admin, an operator with database access can promote an existing,
registered account. Select the intended account explicitly and run parameterized SQL
from a trusted database client:

```sql
UPDATE users SET role = 'admin', token_version = token_version + 1
WHERE email = $1 RETURNING id, email, role;
```

Log in again afterward. No existing account is automatically promoted by migrations.

## Revocation behavior

Access tokens carry a unique JWT ID and the account's token version. Logout persists
a SHA-256 token hash and its expiry in PostgreSQL, so raw JWTs are not stored and the
blacklist survives restarts. Expired entries are ignored and removed on subsequent
logout writes; an expiry index supports cleanup. Logout works without a refresh
cookie and with an invalid or stale cookie. A valid cookie belonging to a different
user returns 403. Without a cookie, logout only revokes the supplied access token;
use the admin revoke endpoint to invalidate every session.

Block, unblock, and revoke operations increment the user's token version and revoke
all stored refresh sessions in one transaction. Unblocking requires a fresh login;
it does not reactivate old tokens. Both access and refresh JWTs check the version,
including refresh sessions created concurrently with revocation. Requests already
authorized before a revocation may complete.

Existing JWTs without the new claims must log in again after this update.
Run migrations before starting updated services; see `development.md`.

## Integration checks

Against a local development stack started through Doppler, from the repository root:

```sh
doppler run -- docker compose exec -T user-service node < services/user-service/tests/admin-security.cjs
```

The test creates two temporary accounts, promotes only its own temporary admin,
checks authorization, validation, block/unblock, all-session revocation, and logout,
and removes its accounts and blacklist entry afterward. Do not run concurrently
with another copy or against a production database.
