/**
 * Checks the Google and Apple sign-in configuration without printing any secret value.
 *
 *   npm run auth:check                           # reads .env
 *   npm run auth:check -- --env .env.production  # another file
 *   npm run auth:check -- --live                 # also asks Google and Apple (no user, no sign-in)
 *
 * --live performs these requests, which send no secrets in clear text and create nothing:
 *  - Google: opens the OAuth authorize URL for GOOGLE_CLIENT_ID and reads Google's error code
 *    (invalid_client = the client ID does not exist or was deleted).
 *  - Apple: opens the authorize URL for APPLE_CLIENT_ID + APPLE_REDIRECT_URI
 *    (invalid_client = unknown Services ID; invalid_request = Return URL not registered / not a web Services ID).
 *  - Apple: calls the token endpoint with a client secret signed by the .p8 key and a dummy code.
 *    invalid_grant means Apple ACCEPTED the Team ID, Key ID, key and Services ID (only the dummy code was refused);
 *    invalid_client means one of those is wrong, or the key was revoked.
 * Exit code: 0 when every configured provider passes, 1 otherwise.
 */
import { readFileSync } from 'fs';
import { importPKCS8, SignJWT } from 'jose';
import { checkAuthConfig, ProviderCheck } from '../src/auth/auth-config';

type Env = Record<string, string | undefined>;
const args = process.argv.slice(2);
const live = args.includes('--live');
const envFile = args[args.indexOf('--env') + 1] && args.includes('--env') ? args[args.indexOf('--env') + 1] : '.env';

function loadEnv(path: string): Env {
  const env: Env = {};
  let text = '';
  try { text = readFileSync(path, 'utf8'); } catch { console.log(`(no ${path}; using the process environment only)`); }
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return { ...env, ...Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(GOOGLE|APPLE)_/.test(k))) };
}

const env = loadEnv(envFile);
const v = (n: string) => (env[n] ?? '').trim();
let failed = false;
const line = (ok: boolean | null, text: string) => console.log(`  ${ok === null ? '·' : ok ? '✓' : '✗'} ${text}`);
const presence = (names: string[]) => names.forEach((n) => line(!!v(n), `${n}: ${v(n) ? `set (${v(n).length} chars)` : 'EMPTY'}`));
const report = (name: string, r: ProviderCheck) => {
  console.log(`  → ${name}: ${r.state.toUpperCase()}`);
  r.problems.forEach((p) => line(false, p));
  if (r.state === 'misconfigured') failed = true;
};

const fetchNoRedirect = (url: string, init: RequestInit = {}) => fetch(url, { ...init, redirect: 'manual', signal: AbortSignal.timeout(15_000) });

async function googleLive() {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({ client_id: v('GOOGLE_CLIENT_ID'), redirect_uri: 'https://herzamanaktif.com/hza-auth-check', response_type: 'id_token', scope: 'openid email', nonce: 'auth-check' }).toString();
  const res = await fetchNoRedirect(url.toString());
  const location = res.headers.get('location') ?? '';
  const authError = new URL(location || 'https://x.invalid').searchParams.get('authError');
  const decoded = authError ? Buffer.from(authError, 'base64url').toString('latin1') : '';
  const code = /invalid_client|deleted_client|disabled_client|redirect_uri_mismatch|unauthorized_client/.exec(decoded)?.[0];
  if (code === 'redirect_uri_mismatch') line(true, 'Google: the client ID exists (it rejected only the probe\'s dummy redirect URL)');
  else if (code) { line(false, `Google: ${code} — the client ID is not valid in Google Cloud`); failed = true; }
  else if (res.status >= 300 && res.status < 400 && !authError) line(true, 'Google: the client ID exists (Google moved on to its sign-in page)');
  else line(null, `Google: no definite answer (HTTP ${res.status}); confirm with a real sign-in`);
  line(null, 'Google: authorized JavaScript origins cannot be checked from here — see AUTH_SETUP.md');
}

async function appleAuthorizeLive() {
  const url = new URL('https://appleid.apple.com/auth/authorize');
  url.search = new URLSearchParams({ client_id: v('APPLE_CLIENT_ID'), redirect_uri: v('APPLE_REDIRECT_URI'), response_type: 'code id_token', response_mode: 'form_post', scope: 'name email', state: 'auth-check', nonce: 'auth-check' }).toString();
  const res = await fetchNoRedirect(url.toString());
  const body = await res.text();
  const code = /"errorCode"\s*:\s*"([a-z_]+)"/.exec(body)?.[1];
  if (code === 'invalid_client') { line(false, 'Apple authorize: invalid_client — APPLE_CLIENT_ID is not a known Services ID'); failed = true; }
  else if (code) { line(false, `Apple authorize: ${code} — the Services ID is not set up for web sign-in, or this exact Return URL is not registered on it`); failed = true; }
  else if (res.status === 200) line(true, 'Apple authorize: Services ID and Return URL accepted');
  else line(null, `Apple authorize: no definite answer (HTTP ${res.status})`);
}

async function appleTokenLive() {
  let secret: string;
  try {
    const key = await importPKCS8(readFileSync(v('APPLE_PRIVATE_KEY_PATH'), 'utf8'), 'ES256');
    secret = await new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: v('APPLE_KEY_ID') }).setIssuer(v('APPLE_TEAM_ID')).setSubject(v('APPLE_CLIENT_ID')).setAudience('https://appleid.apple.com').setIssuedAt().setExpirationTime('5m').sign(key);
  } catch { line(false, 'Apple token: could not sign a client secret with the .p8 key'); failed = true; return; }
  const res = await fetchNoRedirect('https://appleid.apple.com/auth/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: v('APPLE_CLIENT_ID'), client_secret: secret, code: 'hza-auth-check-dummy-code', grant_type: 'authorization_code', redirect_uri: v('APPLE_REDIRECT_URI') }) });
  const error = ((await res.json().catch(() => ({}))) as { error?: string }).error;
  if (error === 'invalid_grant') line(true, 'Apple token: Team ID, Key ID, .p8 key and Services ID ACCEPTED by Apple');
  else if (error === 'invalid_client') { line(false, 'Apple token: invalid_client — Team ID, Key ID, key or Services ID rejected (or key revoked / not linked to this Services ID\'s App ID)'); failed = true; }
  else line(null, `Apple token: unexpected answer (HTTP ${res.status}${error ? `, ${error}` : ''})`);
}

async function main() {
  console.log(`Sign-in configuration check (${envFile}${live ? ', live' : ''}). Values are never printed.\n`);
  const result = checkAuthConfig(env);
  console.log('Google');
  presence(['GOOGLE_CLIENT_ID']);
  report('Google', result.google);
  if (live && result.google.state !== 'not-configured' && v('GOOGLE_CLIENT_ID')) await googleLive().catch(() => line(null, 'Google: could not reach accounts.google.com'));

  console.log('\nApple');
  presence(['APPLE_CLIENT_ID', 'APPLE_TEAM_ID', 'APPLE_KEY_ID', 'APPLE_PRIVATE_KEY_PATH', 'APPLE_REDIRECT_URI']);
  report('Apple', result.apple);
  if (live && v('APPLE_CLIENT_ID') && v('APPLE_REDIRECT_URI')) await appleAuthorizeLive().catch(() => line(null, 'Apple: could not reach appleid.apple.com'));
  if (live && result.apple.state === 'configured') await appleTokenLive().catch(() => line(null, 'Apple: could not reach appleid.apple.com'));
  else if (live) line(null, 'Apple token: skipped until every Apple value and the .p8 key are in place');

  console.log(`\n${failed ? 'Problems found.' : 'No problems found in what could be checked.'} A real sign-in in a browser is still the final test.`);
  process.exit(failed ? 1 : 0);
}
void main();
