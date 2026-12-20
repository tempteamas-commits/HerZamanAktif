import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { IdentityVerifier, VerifiedIdentity } from './auth.types';

abstract class OidcVerifier implements IdentityVerifier {
  abstract readonly provider: 'GOOGLE' | 'APPLE';
  abstract readonly issuer: string | string[];
  abstract readonly jwksUrl: string;
  abstract readonly audienceEnv: string;
  /** One key set per verifier: jose caches the provider's keys and refetches only on an unknown `kid`. */
  private keys?: ReturnType<typeof createRemoteJWKSet>;
  constructor(protected readonly config: ConfigService) {}

  async verify(idToken: string, expectedNonce?: string): Promise<VerifiedIdentity> {
    const audience = this.config.get<string>(this.audienceEnv)?.trim();
    if (!audience) throw new ServiceUnavailableException(`${this.audienceEnv} is not configured`);
    this.keys ??= createRemoteJWKSet(new URL(this.jwksUrl), { cooldownDuration: 30_000, cacheMaxAge: 6 * 3600_000 });
    try {
      const { payload } = await jwtVerify(idToken, this.keys, { issuer: this.issuer, audience, clockTolerance: 30 });
      if (!payload.sub || typeof payload.email !== 'string') throw new Error('missing claims');
      if (expectedNonce && payload.nonce !== expectedNonce) throw new Error('nonce mismatch');
      return { provider: this.provider, subject: payload.sub, email: payload.email, emailVerified: payload.email_verified === true || payload.email_verified === 'true' };
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new UnauthorizedException(`Invalid ${this.provider} identity token`);
    }
  }
}

@Injectable() export class GoogleIdentityVerifier extends OidcVerifier { readonly provider = 'GOOGLE' as const; readonly issuer = ['https://accounts.google.com', 'accounts.google.com']; readonly jwksUrl = 'https://www.googleapis.com/oauth2/v3/certs'; readonly audienceEnv = 'GOOGLE_CLIENT_ID'; }
@Injectable() export class AppleIdentityVerifier extends OidcVerifier { readonly provider = 'APPLE' as const; readonly issuer = 'https://appleid.apple.com'; readonly jwksUrl = 'https://appleid.apple.com/auth/keys'; readonly audienceEnv = 'APPLE_CLIENT_ID'; }
