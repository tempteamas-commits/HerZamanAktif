import { BadGatewayException, BadRequestException, Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { readFile } from 'fs/promises';
import { importPKCS8, SignJWT } from 'jose';
import { randomBytes } from 'crypto';
import { AppleIdentityVerifier } from './oidc-verifiers';
import { IdentityTicketService } from './identity-ticket.service';

type AppleState = { purpose?: string; nonce?: string };
type AppleTokenResponse = { id_token?: string; access_token?: string; refresh_token?: string; error?: string };
export type AppleCallbackResult = { identityTicket: string; identity: { email: string; emailVerified: boolean }; profile: { firstName?: string; lastName?: string; email?: string } };

/** Sign in with Apple, web flow: authorize → form_post callback → code exchange (ES256 client secret from the .p8 key). */
@Injectable()
export class AppleWebAuthService {
  private readonly log = new Logger(AppleWebAuthService.name);
  private secretCache?: { value: string; until: number };
  constructor(private readonly config: ConfigService, private readonly jwt: JwtService, private readonly verifier: AppleIdentityVerifier, private readonly tickets: IdentityTicketService) {}

  async authorizationUrl() {
    const nonce = randomBytes(24).toString('base64url');
    const state = await this.jwt.signAsync({ purpose: 'apple-web-auth', nonce }, { expiresIn: '10m' });
    const url = new URL('https://appleid.apple.com/auth/authorize');
    url.search = new URLSearchParams({ client_id: this.require('APPLE_CLIENT_ID'), redirect_uri: this.require('APPLE_REDIRECT_URI'), response_type: 'code id_token', response_mode: 'form_post', scope: 'name email', state, nonce }).toString();
    return { url: url.toString() };
  }

  async callback(input: { code?: string; id_token?: string; state?: string; user?: string; error?: string }): Promise<AppleCallbackResult> {
    if (input.error) throw new UnauthorizedException(`Apple authorization failed: ${input.error}`);
    if (!input.code || !input.state) throw new BadRequestException('Apple code and state are required');
    let state: AppleState;
    try { state = await this.jwt.verifyAsync(input.state); } catch { throw new UnauthorizedException('Invalid or expired Apple state'); }
    if (state.purpose !== 'apple-web-auth' || !state.nonce) throw new UnauthorizedException('Invalid Apple state');
    const token = await this.exchangeCode(input.code);
    if (!token.id_token) throw new BadGatewayException('Apple token response did not include an identity token');
    const identity = await this.verifier.verify(token.id_token, state.nonce);
    // Apple sends the name only on the very first authorization, and only in this form field.
    let profile: AppleCallbackResult['profile'] = {};
    if (input.user) {
      try {
        const parsed = JSON.parse(input.user) as { name?: { firstName?: string; lastName?: string }; email?: string };
        profile = { firstName: parsed.name?.firstName, lastName: parsed.name?.lastName, email: parsed.email };
      } catch { profile = {}; }
    }
    return { identityTicket: await this.tickets.issue(identity), identity: { email: identity.email, emailVerified: identity.emailVerified }, profile };
  }

  private async exchangeCode(code: string) {
    const body = new URLSearchParams({ client_id: this.require('APPLE_CLIENT_ID'), client_secret: await this.clientSecret(), code, grant_type: 'authorization_code', redirect_uri: this.require('APPLE_REDIRECT_URI') });
    let response: Response;
    try { response = await fetch('https://appleid.apple.com/auth/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body, signal: AbortSignal.timeout(10_000) }); }
    catch { throw new BadGatewayException('Apple token endpoint is unreachable'); }
    const result = (await response.json().catch(() => ({}))) as AppleTokenResponse;
    if (!response.ok || result.error) {
      // Apple's error code only (e.g. invalid_client = wrong Team ID / Key ID / key / Services ID; invalid_grant = bad or reused code).
      this.log.warn({ msg: 'Apple code exchange failed', status: response.status, appleError: typeof result.error === 'string' ? result.error.slice(0, 40) : undefined });
      if (result.error === 'invalid_client') this.secretCache = undefined;
      throw new UnauthorizedException('Apple authorization code exchange failed');
    }
    return result;
  }

  /** Apple's client secret is an ES256 JWT signed with the .p8 key. Short-lived and reused for a few minutes. */
  async clientSecret() {
    if (this.secretCache && this.secretCache.until > Date.now()) return this.secretCache.value;
    let pem: string;
    try { pem = await readFile(this.require('APPLE_PRIVATE_KEY_PATH'), 'utf8'); } catch (e) { if (e instanceof ServiceUnavailableException) throw e; throw new ServiceUnavailableException('Apple private key is not available'); }
    let key;
    try { key = await importPKCS8(pem, 'ES256'); } catch { throw new ServiceUnavailableException('Apple private key is invalid'); }
    const value = await new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: this.require('APPLE_KEY_ID') }).setIssuer(this.require('APPLE_TEAM_ID')).setSubject(this.require('APPLE_CLIENT_ID')).setAudience('https://appleid.apple.com').setIssuedAt().setExpirationTime('15m').sign(key);
    this.secretCache = { value, until: Date.now() + 10 * 60_000 };
    return value;
  }

  private require(name: string) {
    const value = this.config.get<string>(name)?.trim();
    if (!value) throw new ServiceUnavailableException(`${name} is not configured`);
    return value;
  }
}
