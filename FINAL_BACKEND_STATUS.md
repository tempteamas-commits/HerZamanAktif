# Final backend production-readiness audit

_21 December 2026 · audited code: `main` @ `da34720` (report added in the next commit) · audit only, no features added_

**Verdict: NOT READY FOR PRODUCTION.** The code and business rules are complete and pass every test that can run here. Production is blocked by:

- missing external credentials and approvals;
- no live deployment;
- one code-level P0: the API doesn't trust the reverse proxy, so every user would share one rate limit.

**Not tested with real services:** Google, Apple, Strava, SMTP and S3/MinIO. All tests used fake identities, fake Strava data and no mail or object storage. No claim below says any of these works live.

## Test results (clean environment, run twice)

Clean environment means:
- a fresh `npm ci`;
- new, empty `club_test` and `club_ui` databases, with all 5 migrations applied;
- an empty Redis (`FLUSHALL`).

| Suite | Run 1 | Run 2 | Leftover data after each run |
|---|---|---|---|
| `npm run build` | ✅ | n/a | n/a |
| Unit (`npm test`) | ✅ 28/28 | n/a | n/a |
| Backend e2e (`npm run test:e2e`, real Postgres + Redis) | 29/30 | 29/30 | **0 rows** in every table; Redis holds only queue bookkeeping keys, no job data |
| Playwright full stack (site + API, fake identities) | ✅ 38/38 + cleanup | ✅ 38/38 + cleanup | DB back to the seeded 5 rewards |

- **The one e2e failure, both runs:** `uploads and deletes a validated reward image in MinIO`, with `connect ECONNREFUSED 127.0.0.1:9000`. There is no MinIO or Docker in this environment, so S3 behaviour is **unverified**.
- **The Playwright suite is not in the repository.** It lives only in this session's scratch space, so it can't be re-run by others (P1).
- **Fixes to that suite during this audit:** it was writing to a hard-coded database and had no cleanup. Its first run here left 11 tables of data behind. After the fix, both runs leave nothing. These are test-script fixes; the app didn't change.

## 1. Completed backend modules

Each module below has test evidence (unit, e2e or Playwright).

- **Auth:** Google and Apple ID-token checks (signature, issuer, audience, nonce), the 18+ rule, 404 for unregistered and 409 for duplicate registration, the Apple web flow with a one-time code handoff and a 30-minute server ticket, and production start-up checks of the sign-in settings.
- **Sessions:** 15-minute access JWT; 30-day refresh tokens stored as hashes, rotated on use, with reuse detection and logout revoke.
- **Profile, onboarding, addresses:** the onboarding guard blocks members without Strava; the email can't be changed through the profile.
- **Points:** at most 2 eligible activities per Istanbul day, moving time must exceed 1800 seconds, 7-day activation, single activation, reversal with negative balance allowed, expiry worker and sweeper.
- **Orders:** idempotent create, one product per order, cancellation only before shipping, single refund, address snapshot, members can't see each other's orders.
- **Rewards:** public catalog; admin create, edit, remove and image upload. The image upload is untested here because MinIO isn't available.
- **RBAC admin:** 6 roles checked on the server, audit log, no manual point add/remove endpoint (tested).
- **Strava:** OAuth with state and scope check, AES-256-GCM token encryption, token refresh, webhook verification plus a subscription-ID check, queued event processing, tombstones, deauthorize on disconnect.

## 2. Missing or partial features
- **No resend-activation-email endpoint.** A lost email means a lost point (P1).
- **No pagination or search:** admin lists stop at 200, and `GET /me/orders` returns everything (P2).
- **Balance response shape:** `GET /me/points/balance` returns Prisma's raw `{_sum:{amount}}` (P2).
- **No manual review process** for activities that become ineligible (`docs/open-decisions.md`) (P2).

## 3. Auth, JWT, refresh tokens, RBAC, secrets, security
- ✅ **Tokens and RBAC:**
  - JWTs are HS256 and expire after 15 minutes.
  - Refresh tokens rotate in a Serializable transaction, with reuse detection.
  - Admin endpoints use `JwtAuthGuard` plus `RolesGuard` (checked against the database on every request).
  - Helmet, a CORS allowlist, auth endpoints limited to 10/min, and log redaction of tokens, codes and `Location` headers.
- ✅ **Secret files are kept out:** `.dockerignore` and `.gitignore` exclude `.env.*`, `secrets/` and `*.p8`. No secret was found in the git history (checked 18 Dec).
- **P0 (behind a proxy, everyone shares one rate limit):** `trust proxy` is never set (`src/main.ts`), and the throttler counts requests by `req.ip` (`@nestjs/throttler` `getTracker`). Behind the required TLS reverse proxy, every user shares one IP, so sign-in would allow **10 requests per minute for all users combined**, and the general limit would be 120/min.
- **P1 (start-up checks):** `JWT_SECRET` is only checked for presence, not length. `DATA_ENCRYPTION_KEY` is only checked the first time it's used.
- **P1 (refresh token exposure):** the site keeps the refresh token in `localStorage` and has **no Content-Security-Policy**, so a cross-site scripting bug would expose a 30-day refresh token.
- **P2:** Swagger at `/docs` is public in production.

## 4. Strava OAuth, webhooks, retention, external approval
- ✅ **Tested here:**
  - OAuth state is signed and expires after 10 minutes.
  - The scope is checked, and the browser is sent back with 303 redirects (`bagli` / `iptal` / `izin` / `baska-hesap`).
  - Webhooks are verified with the token and the subscription ID, and event details are re-fetched from the Strava API instead of trusted from the event body.
  - 7-day retention purge with blind indexes, immediate unlinking on disconnect.
- **Not tested with Strava:** every test used fakes. There is no Strava app, client ID or secret, and no webhook subscription.
- **P0 (external approval):**
  - Rewarding activities needs Strava's approval under its API agreement.
  - Strava limits new apps to a single connected athlete until Strava reviews them. Confirm in the Strava API settings.
- **P1 (Strava calls):** calls to Strava have **no timeouts** (`strava.service.ts`, `strava-api.service.ts`).
- **P1 (webhook throttling):** the webhook endpoint falls under the global throttle, so Strava's bursts could be refused.

## 5. Points and orders: concurrency and idempotency
- ✅ **Tested under concurrency:**
  - Order creation and cancellation run in Serializable transactions.
  - Unique `idempotencyKey` values on the ledger (`order:…`, `order-refund:…`, `activity-earn:…`, `activity-reversal:…`).
  - The e2e tests prove one activation under concurrent requests and no double spend or double refund.
  - The UI sends one request on a double click, and the same key on retries.
- **P1 (error codes):** the losing request in a race isn't mapped to a clear answer. Prisma serialization failures (P2034) and unique-key collisions (P2002) can reach the client as **HTTP 500**, and there is no automatic retry. Data stays correct; only the response is wrong.
- **P2:** activation runs at the default isolation level. The unique key prevents double credit, but the losing request gets a 500 instead of a 409.

## 6. Queues, email, failed-job security
- ✅ **Queues:** BullMQ queues for email, email recovery, Strava webhooks, retention, point expiry and expiry sweep, with retries and backoff.
- ✅ **Recovery worker:** re-sends emails that were never queued.
- ✅ **Failed-job view:** the `/admin/queues/:queue/failed` endpoint is SUPER_ADMIN only and returns no job data.
- **Not tested:** SMTP. No provider is configured, and no email has been sent.
- **P1 (tokens in Redis):**
  - Email jobs carry the **raw activation token** in Redis.
  - The email queue sets no `removeOnFail`, so failed jobs keep the token indefinitely.
  - The token could be loaded from `deliveryTokenEncrypted` instead.
- **P2:** `failedReason` (cut to 300 characters) may contain an email address from SMTP errors.

## 7. S3/MinIO and reward images
- ✅ **Code:** type check (JPEG, PNG or WebP), 5 MB limit, random file keys, deletion, admin upload UI with progress.
- **Unverified:** the MinIO e2e test can't run here (ECONNREFUSED), and there is no production bucket.
- **P1 (public bucket):** images are served as `S3_PUBLIC_URL/bucket/key`, but no public-read bucket policy is set up, not even by the dev `minio-init`.
- **P2:** the file-type check isn't proven to inspect file contents.

## 8. Frontend ↔ backend integration gaps
- ✅ **Verified by Playwright:**
  - one API client and one refresh;
  - the Apple handoff and ticket, with the ticket not stored;
  - activation token removed from the URL;
  - idempotent ordering;
  - RBAC screens, with 403 handled;
  - sign-in buttons follow `GET /auth/providers`.
- **P0 (deployment):** the site isn't deployed. `herzamanaktif.com` serves a different site (`/giris.html` returns 404), and `api.herzamanaktif.com` doesn't resolve or answer.
- **P1:** no resend-activation button (depends on section 2), and no CSP (section 3).

## 9. Production Docker, migrations, health checks, CI, backups
- ✅ **In place:**
  - multi-stage image running as the `node` user;
  - a one-off `migrate` service the API waits for;
  - Postgres and Redis health checks and persistent volumes;
  - the `.p8` key as a read-only Docker secret;
  - `/health` and `/health/ready` (checks DB and Redis).
- **P1 (CI never runs):** the workflow is at `backend/.github/workflows/ci.yml`, but GitHub only runs workflows from the repository root (`.github/` doesn't exist there), and the steps don't set `working-directory: backend`.
- **P1 (backups):**
  - `db-backup.sh` and `db-restore.sh` call `docker compose` without `-f docker-compose.production.yml`, so they would target the dev stack.
  - No backup schedule, and no restore drill done.
- **P1 (API container):**
  - no `HEALTHCHECK` in the Dockerfile or the API service;
  - port `3000` is published on every network interface instead of only behind the proxy.
- **Not verified:** the production stack has never been started here (no Docker).

## 10. Missing external credentials and legal dependencies (all P0)

| Dependency | Status |
|---|---|
| Google OAuth web client ID, authorized origins, consent screen "In production" | Missing; the client ID isn't in any config |
| Apple Team ID, Key ID, `.p8` key; Services ID with return URL `https://api.herzamanaktif.com/api/v1/auth/apple/callback`; private-relay sender registration | Missing; Apple currently answers `invalid_request` for the Services ID and return URL (checked live 18 and 20 Dec) |
| Strava client ID/secret, webhook subscription, approval for reward use and athlete capacity | Missing |
| SMTP provider, `EMAIL_FROM`, SPF/DKIM | Missing |
| S3 bucket, keys, public-read policy | Missing |
| Production domain/DNS/TLS for the site and `api.` | Missing |
| Legal review: KVKK, membership terms, distance sales/returns, Strava data terms | Not done |
| Real reward catalog and point costs | Business decision pending |

`npm run auth:check -- --env .env.production --live` checks the Google and Apple values against Google and Apple without printing them. Setup steps: `backend/AUTH_SETUP.md`.

## Remaining work

**P0: blocks production**
1. Set `trust proxy` for the reverse proxy, so rate limits apply per user.
2. Provide Google credentials and configure Google Cloud Console.
3. Provide Apple credentials, and fix the Services ID and return URL in the Apple Developer portal.
4. Get a Strava app, webhook subscription and Strava approval for reward use and athlete capacity.
5. Set up SMTP, including registering the sender for Apple's private relay.
6. Set up the S3 bucket and its public-read policy.
7. Deploy the site and API on their domains with TLS.
8. Complete the legal review.
9. Run real-service tests for Google, Apple, Strava, SMTP and S3.

**P1: needed for production quality**
1. Make CI actually run (root workflow with `working-directory`).
2. Commit the Playwright suite to the repository and CI.
3. Map order and activation races to 409 responses or retry them.
4. Take the raw token out of email jobs, and add `removeOnFail`.
5. Add the resend-activation-email endpoint.
6. Add timeouts to Strava calls, and exempt the webhook from throttling.
7. Validate `JWT_SECRET` length and `DATA_ENCRYPTION_KEY` at start-up.
8. Add a CSP to the site, given the refresh token in `localStorage`.
9. Fix the backup and restore scripts for the production stack, schedule backups and run a restore drill.
10. Add an API health check and bind port 3000 to the proxy only.
11. Configure the S3 public-read policy, and test MinIO/S3 image upload.

**P2: can wait**
1. Hide Swagger in production.
2. Pagination and search for admin lists and orders.
3. A stable balance response shape.
4. Return 409 instead of 500 on a concurrent activation.
5. Verify image file contents, not only the declared type.
6. Remove personal data from `failedReason`.
7. A manual review process for activities that become ineligible.
8. Move the refresh token to an httpOnly cookie.

## Verdict

**NOT READY FOR PRODUCTION**
