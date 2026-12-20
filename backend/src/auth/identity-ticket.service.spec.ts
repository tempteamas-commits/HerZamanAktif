import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IdentityTicketService } from './identity-ticket.service';

describe('IdentityTicketService', () => {
  const secret = 'unit-test-secret-at-least-32-characters-long';
  const jwt = new JwtService({ secret });
  const tickets = new IdentityTicketService(jwt, new ConfigService({ JWT_SECRET: secret }));
  const identity = { provider: 'APPLE' as const, subject: 'apple-sub', email: 'a@privaterelay.appleid.com', emailVerified: true };

  it('round-trips a verified identity for the same provider', async () => {
    const t = await tickets.issue(identity);
    await expect(tickets.verify(t, 'APPLE')).resolves.toEqual(identity);
  });

  it('is refused for another provider', async () => {
    const t = await tickets.issue(identity);
    await expect(tickets.verify(t, 'GOOGLE')).rejects.toThrow(/invalid or expired/);
  });

  it('can never pass as an access token, and an access token can never pass as a ticket', async () => {
    const t = await tickets.issue(identity);
    await expect(jwt.verifyAsync(t)).rejects.toThrow();
    const access = await jwt.signAsync({ sub: 'user-id' });
    await expect(tickets.verify(access, 'APPLE')).rejects.toThrow(/invalid or expired/);
  });

  it('expires', async () => {
    const expired = await jwt.signAsync({ typ: 'identity-ticket', provider: 'APPLE', sub: 's', email: 'e', ev: true }, { secret: (tickets as any).secret(), expiresIn: -1 });
    await expect(tickets.verify(expired, 'APPLE')).rejects.toThrow(/invalid or expired/);
  });
});
