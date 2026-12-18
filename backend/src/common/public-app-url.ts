import { ConfigService } from '@nestjs/config';

/** Paths of the static frontend pages the backend sends people back to. Overridable per deployment. */
export const FRONTEND_PATHS = {
  activation: ['PUBLIC_ACTIVATION_PATH', '/aktiflestir.html'],
  account: ['PUBLIC_ACCOUNT_PATH', '/hesabim.html'],
  login: ['PUBLIC_LOGIN_PATH', '/giris.html'],
} as const;

/**
 * Builds an absolute frontend URL. Secrets travel only in the fragment: browsers never send it
 * to the static host, so it does not reach access logs or Referer headers.
 */
export function publicAppUrl(config: ConfigService, page: keyof typeof FRONTEND_PATHS, opts: { query?: Record<string, string>; fragment?: Record<string, string> } = {}) {
  const base = config.get<string>('PUBLIC_APP_URL');
  if (!base) throw new Error('PUBLIC_APP_URL is not configured');
  const [envName, fallback] = FRONTEND_PATHS[page];
  const url = new URL(config.get<string>(envName) || fallback, base.endsWith('/') ? base : `${base}/`);
  for (const [k, v] of Object.entries(opts.query ?? {})) url.searchParams.set(k, v);
  if (opts.fragment) url.hash = new URLSearchParams(opts.fragment).toString();
  return url.toString();
}
