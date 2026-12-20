import { generateKeyPairSync } from 'crypto';
import { assertAuthConfig, checkApple, checkGoogle } from './auth-config';

// Test fixtures only: throwaway keys generated in memory for this test run, never written to disk
// and not registered with Apple. They only exercise the key-format check.
const p256 = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const p384 = generateKeyPairSync('ec', { namedCurve: 'secp384r1' }).privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const file = (content?: string) => () => { if (content === undefined) throw new Error('ENOENT'); return content; };

const apple = {
  APPLE_CLIENT_ID: 'com.herzamanaktif.com',
  APPLE_TEAM_ID: 'ABCDE12345',
  APPLE_KEY_ID: 'KEY1234567',
  APPLE_PRIVATE_KEY_PATH: '/run/secrets/apple_auth_key',
  APPLE_REDIRECT_URI: 'https://api.herzamanaktif.com/api/v1/auth/apple/callback',
};
const GOOGLE = '123456789012-abcdefghijklmnopqrstuvwxyz012345.apps.googleusercontent.com';

describe('sign-in configuration check', () => {
  it('Google: empty is not configured, a real-looking web client ID is configured', () => {
    expect(checkGoogle({}).state).toBe('not-configured');
    expect(checkGoogle({ GOOGLE_CLIENT_ID: GOOGLE })).toEqual({ state: 'configured', problems: [] });
  });

  it('Google: rejects placeholders and non-web-client values', () => {
    expect(checkGoogle({ GOOGLE_CLIENT_ID: '<number>-<id>.apps.googleusercontent.com' }).state).toBe('misconfigured');
    expect(checkGoogle({ GOOGLE_CLIENT_ID: 'GOCSPX-not-a-client-id' }).state).toBe('misconfigured');
  });

  it('Apple: a complete setup with a P-256 key passes', () => {
    expect(checkApple(apple, file(p256))).toEqual({ state: 'configured', problems: [] });
  });

  it('Apple: the example placeholders alone count as not configured', () => {
    const r = checkApple({ APPLE_PRIVATE_KEY_PATH: 'secrets/AuthKey_EXAMPLE.p8', APPLE_REDIRECT_URI: 'https://api.example.com/api/v1/auth/apple/callback' }, file());
    expect(r.state).toBe('not-configured');
  });

  it('Apple: reports each missing or wrong value without echoing any value', () => {
    const r = checkApple({ ...apple, APPLE_TEAM_ID: '', APPLE_KEY_ID: 'short', APPLE_REDIRECT_URI: 'http://localhost:3000/cb?x=1' }, file());
    expect(r.state).toBe('misconfigured');
    expect(r.problems).toEqual(expect.arrayContaining([
      'APPLE_TEAM_ID is empty',
      'APPLE_KEY_ID must be 10 upper-case letters or digits',
      'APPLE_REDIRECT_URI must use https (Apple rejects http and localhost)',
      'APPLE_REDIRECT_URI cannot be localhost',
      'APPLE_REDIRECT_URI path must be /api/v1/auth/apple/callback',
      'APPLE_REDIRECT_URI must not have a query or fragment',
      'APPLE_PRIVATE_KEY_PATH: file not found or not readable',
    ]));
    expect(r.problems.join(' ')).not.toContain('short');
  });

  it('Apple: rejects a key that is not a P-256 PKCS#8 key', () => {
    expect(checkApple(apple, file('not a key')).problems).toContain('Apple private key file is not a valid PKCS#8 .p8 key');
    expect(checkApple(apple, file(p384)).problems).toContain('Apple private key is not a P-256 (ES256) key');
  });

  it('start-up: production refuses a half-finished setup, development only warns', () => {
    const broken = { ...apple, APPLE_TEAM_ID: '' };
    const warnings: string[] = [];
    expect(() => assertAuthConfig({ ...broken, NODE_ENV: 'production' }, (m) => warnings.push(m))).toThrow(/apple: APPLE_TEAM_ID is empty/);
    expect(() => assertAuthConfig({ ...broken, NODE_ENV: 'development' }, (m) => warnings.push(m))).not.toThrow();
    expect(warnings.some((w) => /apple sign-in is misconfigured/.test(w))).toBe(true);
  });

  it('start-up: a provider left empty is disabled, not fatal, even in production', () => {
    const warnings: string[] = [];
    expect(() => assertAuthConfig({ NODE_ENV: 'production' }, (m) => warnings.push(m))).not.toThrow();
    expect(warnings).toHaveLength(2);
  });
});
