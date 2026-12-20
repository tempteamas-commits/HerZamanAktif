import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHmac } from 'crypto';
import { VerifiedIdentity } from './auth.types';

type TicketPayload = { typ: 'identity-ticket'; provider: VerifiedIdentity['provider']; sub: string; email: string; ev: boolean };

/**
 * A short-lived, server-signed proof of an identity the API has already verified with the provider.
 *
 * Apple's ID token is short-lived and is only obtained in the server-side callback, so a new member
 * filling in the registration form could outlive it. After the callback verifies Apple's token, the site
 * gets this ticket instead and uses it for /auth/login and /auth/register.
 *
 * It is signed with a key derived from JWT_SECRET for this purpose only, so it can never be accepted
 * as an access token (and an access token can never be accepted as a ticket).
 */
@Injectable()
export class IdentityTicketService {
  static readonly TTL = '30m';
  constructor(private readonly jwt: JwtService, private readonly config: ConfigService) {}

  private secret() {
    return createHmac('sha256', this.config.getOrThrow<string>('JWT_SECRET')).update('hza:identity-ticket:v1').digest('hex');
  }

  issue(identity: VerifiedIdentity) {
    const payload: TicketPayload = { typ: 'identity-ticket', provider: identity.provider, sub: identity.subject, email: identity.email, ev: identity.emailVerified };
    return this.jwt.signAsync(payload, { secret: this.secret(), expiresIn: IdentityTicketService.TTL });
  }

  async verify(ticket: string, provider: VerifiedIdentity['provider']): Promise<VerifiedIdentity> {
    let p: Partial<TicketPayload>;
    try { p = await this.jwt.verifyAsync<TicketPayload>(ticket, { secret: this.secret() }); }
    catch { throw new UnauthorizedException('Identity ticket is invalid or expired'); }
    if (p.typ !== 'identity-ticket' || p.provider !== provider || !p.sub || typeof p.email !== 'string') throw new UnauthorizedException('Identity ticket is invalid or expired');
    return { provider, subject: p.sub, email: p.email, emailVerified: p.ev === true };
  }
}
