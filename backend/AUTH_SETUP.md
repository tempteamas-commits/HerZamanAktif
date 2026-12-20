# Google and Apple sign-in: production setup

How sign-in works here, what the code already does, and the exact steps that can only be done in Google Cloud Console and the Apple Developer portal.

Check the configuration at any time (values are never printed):

```bash
npm run auth:check -- --env .env.production --live
```

`--live` asks Google and Apple directly, without signing anyone in. For Apple it also confirms that the Team ID, Key ID, `.p8` key and Services ID are accepted. The final test is one real sign-in in a browser for each provider.

## How it works

| | Google | Apple |
|---|---|---|
| Flow | Google Identity Services button on the site (popup) | Redirect to Apple → Apple POSTs to the API → API sends the browser back to the site |
| Proof sent to `/auth/login`, `/auth/register` | Google ID token (in memory only) | 30-minute identity ticket issued by the API after it verified Apple's token |
| Checked by the API | signature (Google keys), issuer, audience = `GOOGLE_CLIENT_ID`, expiry | code exchange with a client secret signed by the `.p8` key; Apple token signature, issuer, audience = `APPLE_CLIENT_ID`, nonce |
| Secret needed | none (no client secret in this flow) | `.p8` private key |
| Redirect / return URL | none | `https://api.herzamanaktif.com/api/v1/auth/apple/callback` |

The site asks the API which methods are on (`GET /api/v1/auth/providers`) and takes the Google client ID from there, so the site and the API always use the same value. A method that is not configured shows a disabled button with a note.

In production the API **refuses to start** when a provider is partly or wrongly configured, for example a missing Team ID, an unreadable or invalid key, or a placeholder or http return URL. A provider left completely empty is only disabled, with a warning in the log.

## Google Cloud Console

1. **APIs & Services → Credentials → Create credentials → OAuth client ID**, type **Web application**. You can reuse an existing web client.
2. **Authorized JavaScript origins**, where the site (not the API) is served:
   - `https://herzamanaktif.com`
   - `https://www.herzamanaktif.com` (only if the site is also served on www)
   - `http://localhost:8080` and `http://localhost` (local testing with `python3 serve.py`; Google asks for both. Open the site at `localhost`, not `127.0.0.1`.)
   - `http://localhost:3000` is **not** needed: that is the API, and the button never runs there.
3. **Authorized redirect URIs:** none are used by this flow. The old entries (`…/auth/google/callback`) are not served by the API and can be removed.
4. **OAuth consent screen** (Google Auth Platform):
   - User type **External**; publishing status **In production**. In *Testing*, only listed test users can sign in.
   - App name, user support e-mail, developer contact.
   - Authorized domain `herzamanaktif.com`.
   - Home page `https://herzamanaktif.com` and privacy policy `https://herzamanaktif.com/kvkk.html`.
   - Scopes: only `openid`, `email`, `profile` (non-sensitive). Showing a logo may require Google's brand verification.
5. Copy the client ID (`<number>-<id>.apps.googleusercontent.com`) into `GOOGLE_CLIENT_ID` in the API's `.env.production`. The **client secret is not used**; do not deploy it.
6. **Site hosting headers:** if the host sends `Cross-Origin-Opener-Policy`, it must be `same-origin-allow-popups` (not `same-origin`), or the Google popup cannot report back. If a Content-Security-Policy is added, allow `https://accounts.google.com/gsi/` for script, frame, connect and style.

## Apple Developer portal (Certificates, Identifiers & Profiles)

1. **Identifiers → App IDs:** the app's primary App ID has the **Sign in with Apple** capability turned on (*Enable as a primary App ID*).
2. **Identifiers → Services IDs:** make sure `com.herzamanaktif.com` is listed **in this Services IDs list**. An App ID with the same name does not work for web sign-in, and one identifier cannot be both.
   - If it is not there, create a Services ID, for example `com.herzamanaktif.web`, and put that value in `APPLE_CLIENT_ID`.
   - Turn on **Sign in with Apple**, then **Configure**:
     - Primary App ID: the App ID from step 1.
     - **Domains and Subdomains:** `api.herzamanaktif.com`.
     - **Return URLs:** `https://api.herzamanaktif.com/api/v1/auth/apple/callback`. This exact text: https, no trailing slash, no query.
   - Save, Continue, Save.

   Today Apple answers `invalid_request: Invalid client id or web redirect url` for `com.herzamanaktif.com` with this return URL (checked 18 and 20 December 2026). So this step is not done yet, or not done on a Services ID.
3. **Keys:** a key with **Sign in with Apple** enabled and configured for the primary App ID. Download the `.p8` file (Apple allows only one download). Its 10-character **Key ID** goes in `APPLE_KEY_ID`. If the key was lost or revoked, create a new one.
4. **Membership details:** the 10-character **Team ID** goes in `APPLE_TEAM_ID`.
5. **Private e-mail relay** (needed for the point activation e-mails). Members who hide their address get `…@privaterelay.appleid.com`. Apple forwards mail to them only from registered senders: **Services → Sign in with Apple for Email Communication**, register the sending domain or address used in `EMAIL_FROM`, with SPF (and DKIM) set up for it.

## Server

```bash
cp .env.production.example .env.production            # fill in every <...>
mkdir -p secrets
cp /secure/place/AuthKey_<KEYID>.p8 secrets/apple_auth_key.p8
sudo chown root:1000 secrets/apple_auth_key.p8 && sudo chmod 0440 secrets/apple_auth_key.p8
npm run auth:check -- --env .env.production --live      # on the server, before starting
docker compose -f docker-compose.production.yml up -d --build
```

- The key is mounted read-only at `/run/secrets/apple_auth_key` as a Docker secret. `.dockerignore` keeps `.env.*`, `secrets/` and `*.p8` out of the image, and `.gitignore` keeps them out of git.
- `api.herzamanaktif.com` must be live over HTTPS, and the reverse proxy must pass POST bodies to `/api/v1/auth/apple/callback`.
- `PUBLIC_APP_URL=https://herzamanaktif.com` (where Apple returns are sent on), and `CORS_ORIGINS` must list the site's origins.
- The site must be built with `API_BASE_URL=https://api.herzamanaktif.com/api/v1`.

## Final real tests (need a person and real accounts)

1. **Google, new account:** button → popup → registration form → account created → Strava step.
2. **Google, same account again:** goes straight to Hesabım.
3. **Apple, new account:** Apple page → back to the form with the name filled in → account created. Also try with *Hide My Email*, and check that the activation e-mail arrives through the relay.
4. **Apple, same account again:** goes straight to Hesabım.
5. **Apple, cancel on Apple's page:** "Apple ile giriş iptal edildi." is shown.
6. **API log:** no token, code or key in the API log.
