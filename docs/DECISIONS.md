# PairScope architectural decisions

Review baseline is merged `dev` (`ae0add7`). Accepted implementation decisions, PS-9 work and proposals have separate status labels.

## 1. Service boundaries

**Status — Accepted, implemented in dev.**

User Service owns identity and authentication, Session Service owns sessions and participants, and Organization Service owns organizations and membership. Each owns its database; a single PostgreSQL server can host all three local databases. The gateway validates account JWTs and forwards signed user context to service APIs. Services enforce resource permissions. Redis holds account revocation state.

A modular monolith would simplify local development and cross-domain transactions, while shared tables would remove some network calls. Separate services make domain ownership explicit and permit independent changes, at the cost of network failures, deployment coordination and cross-service consistency. Keep the service boundary explicit as features grow.

## 2. Atomic creation and idempotency

**Status — Accepted, implemented in dev.**

A new session must have its owner participant and a new organization must have its owner membership. Each service creates the record, owner association and idempotency outcome within its local database transaction. Clients send an `Idempotency-Key`; the service scopes the request by user and operation and checks a request hash before reusing a stored result.

Separate writes would be simpler but could leave an ownerless session or organization. Client-generated IDs alone prevent some duplicate inserts but cannot distinguish different payloads sent with the same key. The transaction and idempotency record handle ordinary retries. Concurrent duplicate requests may still require retry or conflict handling. Expiry and cleanup of stored keys remain a follow-up.

## 3. Session invitations and organization membership

**Status — Accepted design; session invitation implementation is in progress under PS-9.**

Session participation grants access to a particular collaboration or interview. Organization membership represents a longer-lived workspace relationship. Keep their invitation lifecycles separate, with role and authorization checks owned by their respective services. Session invitations should be single-use, time-limited and consumed on an explicit join. A registered participant can join with their account; a guest receives a credential scoped to that session after redemption.

A single generic membership table or shared invitation workflow would reduce some duplicated mechanics, but would couple different ownership and access rules. Separate domain models let each lifecycle evolve independently. Shared utilities can be considered once the workflows are established.

## 4. Asynchronous invitation delivery

**Status — Proposed; PS-9 work in progress.**

Use RabbitMQ to publish an invitation-email event when Session Service creates an invite. The notification consumer would send the invite link asynchronously. A guest credential is issued after the invitation is accepted. The email does not carry a guest JWT. Store the invitation token hash and enforce expiry at both redemption and delivery.

Sending SMTP email inline is easier initially but ties session requests to mail-provider latency and availability. Asynchronous delivery requires broker configuration, bounded retries, an expiry policy and handling of publish or delivery failures. A durable outbox is an option if reliable retries across database and broker failures are required. Notification Service is part of the in-progress branch and is not a shipped dev capability.

## 5. Authentication provider

**Status — Open.**

The current login implementation uses User Service, JWT access and refresh tokens, and Redis-backed revocation checks. Evaluate keeping this flow against adopting Keycloak for identity and token lifecycle management.

Keycloak can centralize account authentication, identity federation and security configuration, but introduces another service and integration questions around guest access, application roles and existing accounts. Keeping the current approach preserves control and reduces operational dependencies, but means maintaining authentication and revocation behavior. No migration decision has been made.

## 6. Personal workspace and tenant boundaries

**Status — Open.**

The current session model uses a nullable organization ID and a creator ID. The frontend distinguishes personal and organization workspaces. Decide whether personal workspaces should remain an implicit user-owned context or become explicit tenant/workspace records alongside organizations.

An explicit model could unify session ownership and policy checks for both kinds of workspace, but introduces additional data migration and membership semantics. An implicit personal context is simpler at the current stage, but requires consistently applying distinct personal and organization rules. Define authorization at service boundaries before claiming tenant isolation.

## 7. Live collaboration, debugging and replay

**Status — Proposed future architecture.**

Evaluate a realtime connection layer for editor presence, shared code changes and debugger interactions, with Session Service remaining the owner of session access and lifecycle. Explore a replay model that records ordered collaboration/debug events with periodic snapshots, so an authorized viewer can reconstruct the session without relying on a live connection.

Extending Session Service directly would reduce infrastructure at first but couples realtime scaling with CRUD. A dedicated realtime component separates connection-heavy work, while event logging for replay adds storage, ordering, retention and privacy decisions. The protocol, ownership of execution/debugging, replay format and persistence guarantees are still to be designed.
