# HerZamanAktif: project status

_Date: 18 December 2026 · Code: `main` @ `8a11e9d`_

## Summary

HerZamanAktif is a sports club website. Members connect their Strava account, earn **Aktif Puan** (points) from eligible activities, and exchange those points for rewards. The site is a static, multi-page Turkish website. A NestJS API sits behind it.

**Where things stand:** the frontend and backend are connected. The whole member journey works end to end on a local machine, using test sign-in identities: sign-up → Strava → points → activation → order → cancel. **It is not live yet.** The real Google, Apple, Strava, email and image-storage services still need accounts, credentials and a live check. A production server, domain and reward catalog are also still needed.

| Area | Status |
|---|---|
| Backend business rules | ✅ Done and tested |
| Frontend ↔ backend integration | ✅ Done and tested locally |
| Admin panel | ✅ Done (role-based) |
| Live third-party integrations | ⏳ Waiting for credentials, not verified |
| Production deployment | ⏳ Not started (Docker files ready) |
| Content and legal | ⏳ Waiting for real content and legal review |

---

## Business rules (fixed, enforced by the backend)

- Sign-in with **Google or Apple only**. No email/password.
- Members must be **18 or older**. Membership needs a completed profile and a **Strava** connection.
- Supported sports: **running, cycling, padel, fitness**.
- An activity counts only if its moving time is **over 30 minutes**.
- At most **2 eligible activities per day** count (Istanbul time).
- Each eligible activity gives **1 point right**. The member gets an email and must activate the right within **7 days**. Points are added only after activation.
- Balances can go **negative**, for example after Strava deletes an activity, and this is shown openly.
- There is **no manual add/remove of points** anywhere.
- Anyone can browse the reward catalog. Only members can order.
- **One product per order.** There is no cart, stock, variants or payment.
- An order can be cancelled **only before shipping**, with a single refund.
- Admin permissions are **role-based**.

> These rules replaced the old website's rules. The following were removed:
> - event codes and invites
> - photo proof and challenges
> - the 50-point welcome bonus and points per km
> - stock
> - email/password sign-in

---

## Backend (`backend/`)

**Stack:** NestJS 11, Prisma 6 + PostgreSQL 16, Redis + BullMQ (background jobs), S3-compatible storage (MinIO) for images, SMTP for email.

### Completed
- **Sign-in:** Google and Apple, JWT access token + rotating refresh token, logout, age check, account status (active/suspended).
  - Apple uses a one-time code handoff, so tokens never appear in the URL.
- **Profile and addresses:** profile, onboarding, address create/update/delete.
- **Strava:** OAuth connect and disconnect, webhook, activity import, sport mapping, eligibility rules, deletions.
  - After connecting, Strava sends the browser back to the account page.
- **Points:** a ledger (point history), pending rights, an activation email with a 7-day link (the token is kept out of the server logs), balance.
- **Rewards:** public catalog, single reward lookup.
- **Orders:** idempotent ordering (retrying cannot create a duplicate), cancel with refund, status flow, an address snapshot taken when the order is placed.
- **Admin, role-based:**
  - analytics
  - users and their status
  - products, with image upload and removal
  - orders, which only move forward (shipping requires a carrier and tracking number)
  - role assignment
  - queues, with failed jobs and retry
- **Security:**
  - Helmet, a CORS allowlist and rate limits on sign-in
  - encryption of sensitive data
  - secrets, codes and tokens hidden in logs
  - data retention: old activity details are purged
- **Fixes made during integration:**
  - The dashboard no longer leaks token hashes.
  - Clearer 404/409 errors on sign-in and rewards.
  - Admin roles are included on the profile.
  - New failed-jobs view.
  - Purged activities are sorted last.
- **Tests:** 16/16 unit tests and 27/28 end-to-end tests pass.
  - The one failure is the MinIO image upload test. It needs Docker, which this environment didn't have.

### Missing / open
1. **No "resend activation email" endpoint.** If the email is lost, the member can't activate that point.
2. **Refresh token is in the browser's localStorage.** An httpOnly cookie would be safer. This is a design decision.
3. **Balance response shape** is `{ _sum: { amount } }`. A simple `{ balance }` is recommended.
4. **No pagination or search** in the admin lists (capped at 200) or in the member's order list.
5. **The image upload (MinIO/S3) test** hasn't been run here.
6. **Not verified with real accounts:** Google, Apple, Strava, SMTP, S3.
7. **Open product decisions** (see `backend/docs/open-decisions.md`):
   - Strava's permission to use activity data for rewards
   - the sport mapping
   - how to review activities that become ineligible
   - the Apple private-relay email

Details: `backend/BACKEND_GAPS.md`.

---

## Frontend (site root, `src/`, `assets/`)

**Stack:** static HTML/CSS/JS. Pages are generated with `node build.mjs` from `src/layout.html` and `src/pages/*.html`. GSAP/Lenis handle motion. The API base URL and Google client ID come from `.env`.

### Completed
- **Pages:**
  - Home, Nasıl çalışır, Puan topla, Hediyeler, Kulüp, Etkinlikler, SSS, KVKK
  - Katıl and Giriş (sign-up and sign-in)
  - Hesabım (account)
  - **Aktifleştir** (new: point activation)
  - **Yönetim** (new: admin panel)
- **API layer (`assets/js/api.js`):**
  - one central client
  - one token refresh at a time, shared across tabs
  - the session is cleared if refresh fails
  - Turkish error messages and labels
  - a support code (request ID) on server errors
- **Sign-up / sign-in:**
  - Google and Apple buttons
  - registration form with the 18+ check and KVKK consent
  - a 4-step onboarding guide
- **Rewards store:** sport filters, loading/empty/error states.
- **Order flow:**
  - checks: guest, onboarding not finished, balance too low
  - pick an address or add a new one → summary showing the balance after the order → confirm
  - protected against double clicks and network retries
- **Hesabım (account):**
  - balance (negative balances shown clearly) and Strava card
  - pending rights with expiry dates, activities with reasons in Turkish, point history
  - orders with a timeline, tracking and cancel
  - addresses and profile
- **Activation page:** the token is removed from the URL right away. A link that was already used shows a clear message.
- **Admin panel:** tabs by role, tables that work on mobile, forbidden (403) responses shown politely, no manual points control.
- **Accessibility:** semantic HTML, keyboard-friendly dialogs, `prefers-reduced-motion`, mobile layout.
- **Testing:** an automated browser test of the full stack passed **32/32 checks**.

### Missing / open
1. **No real content yet:**
   - the reward catalog and point costs (5 placeholder rewards exist for testing only)
   - photos (stock placeholders)
   - final logo as SVG
   - final brand colour and fonts
   - event calendar
   - contact channel
2. **`GOOGLE_CLIENT_ID` not set.** Until it is, the Google button says "not available yet".
3. **No resend-activation button.** It depends on backend item 1.
4. **Legal texts** (KVKK, membership terms, distance sales and returns) need a lawyer's review.
5. **Not done yet:** a formal accessibility audit and cross-browser testing on real devices.
6. **No analytics or error monitoring yet.** If added, tokens must never be sent to them.

---

## What is needed to go live

| Item | Owner |
|---|---|
| Google OAuth client ID (web) and Apple Sign in with Apple service | Business / dev |
| Strava API app, webhook subscription, and approval for reward use | Business |
| SMTP provider (activation emails) | Business |
| S3-compatible storage for reward images | Dev / ops |
| Server, PostgreSQL, Redis, domain, HTTPS (`backend/DEPLOYMENT.md`) | Dev / ops |
| Real reward catalog and point costs | Business |
| Legal review of KVKK and terms | Legal |
| Live test of every integration with real accounts | Dev |

## Where to find things

- Run locally: `docs/BACKEND.md`
- Backend: `backend/README.md`, `backend/DEPLOYMENT.md`, `backend/SECURITY.md`
- Open gaps: `backend/BACKEND_GAPS.md`
- Open decisions: `backend/docs/open-decisions.md`
- Design: `DESIGN.md`
