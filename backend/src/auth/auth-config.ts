import { readFileSync } from 'fs';
import { createPrivateKey } from 'crypto';

/**
 * Google / Apple sign-in configuration check. Pure: reads only the values it is given (plus the .p8 file
 * for Apple) and never returns or logs a secret value. Used at start-up, by GET /auth/providers and by
 * `npm run auth:check`.
 */
export type ProviderState = 'configured' | 'not-configured' | 'misconfigured';
export type ProviderCheck = { state: ProviderState; problems: string[] };
export type AuthConfigCheck = { google: ProviderCheck; apple: ProviderCheck };
type Env = Record<string, string | undefined>;

/** The callback path the API serves (global prefix + controller route). Apple's return URL must end with it. */
export const APPLE_CALLBACK_PATH = '/api/v1/auth/apple/callback';
const GOOGLE_CLIENT_ID = /^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/;
const APPLE_TEN_CHAR_ID = /^[A-Z0-9]{10}$/;
const APPLE_SERVICES_ID = /^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
const PLACEHOLDER = /example|change-me|changeme|your[-_]|xxx|<|>/i;

const value = (env: Env, name: string) => (env[name] ?? '').trim();

export function checkGoogle(env: Env): ProviderCheck {
  const id = value(env, 'GOOGLE_CLIENT_ID');
  if (!id) return { state: 'not-configured', problems: ['GOOGLE_CLIENT_ID is empty'] };
  const problems: string[] = [];
  if (PLACEHOLDER.test(id)) problems.push('GOOGLE_CLIENT_ID looks like a placeholder');
  else if (!GOOGLE_CLIENT_ID.test(id)) problems.push('GOOGLE_CLIENT_ID is not a Google web client ID (<number>-<id>.apps.googleusercontent.com)');
  return { state: problems.length ? 'misconfigured' : 'configured', problems };
}

/** readKey is injectable for tests; by default it reads the file at APPLE_PRIVATE_KEY_PATH. */
export function checkApple(env: Env, readKey: (path: string) => string = (p) => readFileSync(p, 'utf8')): ProviderCheck {
  const names = ['APPLE_CLIENT_ID', 'APPLE_TEAM_ID', 'APPLE_KEY_ID', 'APPLE_PRIVATE_KEY_PATH', 'APPLE_REDIRECT_URI'];
  const set = names.filter((n) => value(env, n));
  // The example file pre-fills the key path and redirect URI with placeholders; those alone are not "configured".
  const meaningful = set.filter((n) => !PLACEHOLDER.test(value(env, n)));
  if (!meaningful.length) return { state: 'not-configured', problems: ['Apple sign-in values are empty or placeholders'] };
  const problems = names.filter((n) => !value(env, n)).map((n) => `${n} is empty`);

  const clientId = value(env, 'APPLE_CLIENT_ID');
  if (clientId && !APPLE_SERVICES_ID.test(clientId)) problems.push('APPLE_CLIENT_ID is not a Services ID (reverse-DNS, e.g. com.company.web)');
  for (const n of ['APPLE_TEAM_ID', 'APPLE_KEY_ID']) {
    const v = value(env, n);
    if (v && PLACEHOLDER.test(v)) problems.push(`${n} is still a placeholder`);
    else if (v && !APPLE_TEN_CHAR_ID.test(v)) problems.push(`${n} must be 10 upper-case letters or digits`);
  }

  const redirect = value(env, 'APPLE_REDIRECT_URI');
  if (redirect) {
    let url: URL | undefined;
    try { url = new URL(redirect); } catch { problems.push('APPLE_REDIRECT_URI is not a URL'); }
    if (url) {
      if (PLACEHOLDER.test(url.hostname)) problems.push('APPLE_REDIRECT_URI still points at a placeholder host');
      if (url.protocol !== 'https:') problems.push('APPLE_REDIRECT_URI must use https (Apple rejects http and localhost)');
      if (['localhost', '127.0.0.1'].includes(url.hostname)) problems.push('APPLE_REDIRECT_URI cannot be localhost');
      if (url.pathname !== APPLE_CALLBACK_PATH) problems.push(`APPLE_REDIRECT_URI path must be ${APPLE_CALLBACK_PATH}`);
      if (url.search || url.hash) problems.push('APPLE_REDIRECT_URI must not have a query or fragment');
    }
  }

  const keyPath = value(env, 'APPLE_PRIVATE_KEY_PATH');
  if (keyPath) {
    let pem: string | undefined;
    try { pem = readKey(keyPath); } catch { problems.push('APPLE_PRIVATE_KEY_PATH: file not found or not readable'); }
    if (pem !== undefined) {
      try {
        const key = createPrivateKey(pem);
        if (key.asymmetricKeyType !== 'ec' || key.asymmetricKeyDetails?.namedCurve !== 'prime256v1') problems.push('Apple private key is not a P-256 (ES256) key');
      } catch { problems.push('Apple private key file is not a valid PKCS#8 .p8 key'); }
    }
  }
  return { state: problems.length ? 'misconfigured' : 'configured', problems };
}

export function checkAuthConfig(env: Env = process.env): AuthConfigCheck {
  return { google: checkGoogle(env), apple: checkApple(env) };
}

/**
 * Start-up rule: in production a half-finished or invalid provider setup stops the API, so a broken
 * sign-in is never deployed silently. A provider left completely empty is only disabled (with a warning).
 */
export function assertAuthConfig(env: Env = process.env, warn: (msg: string) => void = console.warn): AuthConfigCheck {
  const result = checkAuthConfig(env);
  const production = value(env, 'NODE_ENV') === 'production';
  const broken: string[] = [];
  for (const [name, r] of Object.entries(result) as [string, ProviderCheck][]) {
    if (r.state === 'not-configured') warn(`[auth] ${name} sign-in is disabled: ${r.problems.join('; ')}`);
    if (r.state !== 'misconfigured') continue;
    if (production) broken.push(`${name}: ${r.problems.join('; ')}`);
    else warn(`[auth] ${name} sign-in is misconfigured: ${r.problems.join('; ')}`);
  }
  if (broken.length) throw new Error(`Sign-in configuration is invalid. ${broken.join(' | ')}`);
  return result;
}
