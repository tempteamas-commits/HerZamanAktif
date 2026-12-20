import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request = require('supertest');
import { PrismaClient } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import { AppModule } from '../src/app.module';
import { IDENTITY_VERIFIERS, IdentityVerifier } from '../src/auth/auth.types';
import { AppleHandoffStore } from '../src/auth/apple-handoff.store';
import { IdentityTicketService } from '../src/auth/identity-ticket.service';

// Endpoints and behaviours the web UI relies on (see BACKEND_GAPS.md).
// Identity tokens are faked here only: "<provider>:<subject>:<email>".
const fakeVerifier = (provider: 'GOOGLE' | 'APPLE'): IdentityVerifier => ({
  provider,
  async verify(idToken: string) {
    const [p, subject, email] = idToken.split(':');
    if (p !== provider) throw new Error('wrong provider');
    return { provider, subject, email, emailVerified: true };
  },
});

describe('UI integration contract', () => {
  let app: INestApplication;
  let jwt: JwtService;
  let handoff: AppleHandoffStore;
  let tickets: IdentityTicketService;
  const prisma = new PrismaClient();
  const run = Date.now();
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(IDENTITY_VERIFIERS).useValue([fakeVerifier('GOOGLE'), fakeVerifier('APPLE')])
      .compile();
    jwt = module.get(JwtService);
    handoff = module.get(AppleHandoffStore);
    tickets = module.get(IdentityTicketService);
    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { endsWith: `.${run}.ui.test` } } });
    await prisma.$disconnect();
    await app.close();
  });

  const registration = (idToken: string) => ({ provider: 'GOOGLE', idToken, firstName: 'Ada', lastName: 'Koşar', birthDate: '1990-05-01', phone: '5551112233', city: 'İzmir', sports: ['RUNNING', 'PADEL'] });

  it('tells an unregistered identity apart (404), registers it once (409 on repeat) and then logs in', async () => {
    const idToken = `GOOGLE:sub-${run}:new.${run}.ui.test`;
    await http().post('/api/v1/auth/login').send({ provider: 'GOOGLE', idToken }).expect(404);
    const created = await http().post('/api/v1/auth/register').send(registration(idToken)).expect(201);
    expect(created.body).toMatchObject({ accessToken: expect.any(String), refreshToken: expect.any(String) });
    await http().post('/api/v1/auth/register').send(registration(idToken)).expect(409);
    await http().post('/api/v1/auth/login').send({ provider: 'GOOGLE', idToken }).expect(201);
  });

  it('rejects an under-18 registration with 400', async () => {
    const birth = new Date(); birth.setFullYear(birth.getFullYear() - 17);
    await http().post('/api/v1/auth/register').send({ ...registration(`GOOGLE:minor-${run}:minor.${run}.ui.test`), birthDate: birth.toISOString().slice(0, 10) }).expect(400);
  });

  it('answers 403 for a suspended account instead of a missing one', async () => {
    const idToken = `GOOGLE:susp-${run}:susp.${run}.ui.test`;
    const { body } = await http().post('/api/v1/auth/register').send(registration(idToken)).expect(201);
    await prisma.user.update({ where: { id: body.user.id }, data: { status: 'SUSPENDED' } });
    await http().post('/api/v1/auth/login').send({ provider: 'GOOGLE', idToken }).expect(403);
  });

  it('exposes the member admin roles on the profile for role-based navigation', async () => {
    const user = await prisma.user.create({ data: { email: `roles.${run}.ui.test`, firstName: 'R', lastName: 'L', birthDate: new Date('1990-01-01'), phone: '1', city: 'İzmir', sports: ['RUNNING'], adminRoles: { create: [{ role: 'ORDER_MANAGER' }] } } });
    const token = await jwt.signAsync({ sub: user.id });
    const { body } = await http().get('/api/v1/me/profile').set('authorization', `Bearer ${token}`).expect(200);
    expect(body.adminRoles).toEqual(['ORDER_MANAGER']);
  });

  it('keeps secrets out of the dashboard and lists purged activities by activity day', async () => {
    const user = await prisma.user.create({ data: { email: `dash.${run}.ui.test`, firstName: 'D', lastName: 'B', birthDate: new Date('1990-01-01'), phone: '1', city: 'İzmir', sports: ['RUNNING'], onboardingCompletedAt: new Date() } });
    const recent = await prisma.activity.create({ data: { userId: user.id, providerActivityId: `dash-${run}`, sport: 'RUNNING', movingTimeSeconds: 1900, startedAt: new Date(), endedAt: new Date(), activityDay: new Date('2026-12-18'), status: 'PENDING' } });
    await prisma.activity.create({ data: { userId: user.id, sport: 'CYCLING', activityDay: new Date('2026-12-01'), status: 'ACTIVATED', sourcePurgedAt: new Date() } });
    await prisma.pointActivation.create({ data: { activityId: recent.id, tokenHash: `hash-${run}`, deliveryTokenEncrypted: 'secret', expiresAt: new Date(Date.now() + 86400000) } });
    const token = await jwt.signAsync({ sub: user.id });
    const { body } = await http().get('/api/v1/me/dashboard').set('authorization', `Bearer ${token}`).expect(200);
    expect(body.activities.map((a: { activityDay: string }) => a.activityDay.slice(0, 10))).toEqual(['2026-12-18', '2026-12-01']);
    expect(body.activities[1].endedAt).toBeNull();
    expect(JSON.stringify(body)).not.toMatch(/tokenHash|deliveryTokenEncrypted|providerActivityId/);
    expect(body.pendingActivations[0]).toMatchObject({ expiresAt: expect.any(String), activity: { sport: 'RUNNING' } });
  });

  it('answers 404 for an unknown reward', () => http().get('/api/v1/rewards/does-not-exist').expect(404));

  it('sends the browser back to the account page after the Strava OAuth screen', async () => {
    const denied = await http().get('/api/v1/strava/callback?error=access_denied').expect(303);
    expect(denied.headers.location).toMatch(/\/hesabim\.html\?strava=hata&neden=iptal$/);
    const noScope = await http().get('/api/v1/strava/callback?code=c&state=s&scope=read').expect(303);
    expect(noScope.headers.location).toMatch(/neden=izin$/);
    const badState = await http().get('/api/v1/strava/callback?code=c&state=bad&scope=read,activity:read_all').expect(303);
    expect(badState.headers.location).toMatch(/strava=hata&neden=genel$/);
  });

  it('redeems an Apple handoff code exactly once', async () => {
    const value = { identityTicket: 't', identity: { email: 'y', emailVerified: true }, profile: {} };
    const code = await handoff.put(value);
    await http().post('/api/v1/auth/apple/exchange').send({ code }).expect(201, value);
    await http().post('/api/v1/auth/apple/exchange').send({ code }).expect(401);
  });

  it('registers and logs in an Apple member with the server-issued identity ticket', async () => {
    const identityTicket = await tickets.issue({ provider: 'APPLE', subject: `apple-${run}`, email: `apple.${run}.ui.test`, emailVerified: true });
    await http().post('/api/v1/auth/login').send({ provider: 'APPLE', identityTicket }).expect(404);
    const { idToken: _unused, ...form } = registration('x');
    const created = await http().post('/api/v1/auth/register').send({ ...form, provider: 'APPLE', identityTicket }).expect(201);
    expect(created.body.user.email).toBe(`apple.${run}.ui.test`);
    await http().post('/api/v1/auth/login').send({ provider: 'APPLE', identityTicket }).expect(201);
    // A ticket is bound to its provider, is never an access token, and must come alone.
    await http().post('/api/v1/auth/login').send({ provider: 'GOOGLE', identityTicket }).expect(401);
    await http().get('/api/v1/me/profile').set('authorization', `Bearer ${identityTicket}`).expect(401);
    await http().post('/api/v1/auth/login').send({ provider: 'APPLE', identityTicket, idToken: `APPLE:apple-${run}:x` }).expect(400);
    await http().post('/api/v1/auth/login').send({ provider: 'APPLE' }).expect(400);
  });

  it('publishes which sign-in methods are open, without secrets', async () => {
    const { body } = await http().get('/api/v1/auth/providers').expect(200);
    expect(Object.keys(body).sort()).toEqual(['apple', 'google']);
    expect(typeof body.google.enabled).toBe('boolean');
    expect(body.google.enabled ? body.google.clientId : null).toBe(body.google.clientId);
    expect(Object.keys(body.apple)).toEqual(['enabled']);
    expect(JSON.stringify(body)).not.toMatch(/BEGIN|PRIVATE|secret|p8/i);
  });

  it('sends a cancelled Apple sign-in back to the sign-in page', async () => {
    const res = await http().post('/api/v1/auth/apple/callback').type('form').send({ error: 'user_cancelled_authorize' }).expect(303);
    expect(res.headers.location).toMatch(/\/giris\.html#apple-hata=iptal$/);
  });
});
