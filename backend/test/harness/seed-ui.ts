/**
 * LOCAL UI TESTING ONLY. Seeds sample data into the local database.
 *   npx ts-node test/harness/seed-ui.ts rewards
 *   npx ts-node test/harness/seed-ui.ts member <email> <activationToken> [admin]
 * Reward names, prices and images here are placeholders for screen testing, not the real catalogue.
 */
import { PrismaClient } from '@prisma/client';
import { createHash, randomUUID } from 'crypto';

const prisma = new PrismaClient();
const site = process.env.SITE_URL ?? 'http://localhost:8080';
const day = (offset: number) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - offset); return d; };
const dayOnly = (offset: number) => new Date(`${day(offset).toISOString().slice(0, 10)}T00:00:00.000Z`);

async function rewards() {
  await prisma.reward.deleteMany({ where: { orders: { none: {} } } });
  const rows: [string, string, 'RUNNING' | 'CYCLING' | 'PADEL' | 'FITNESS', number, string | null][] = [
    ['Spor Çorap Seti', 'Nefes alan kumaşı ve destekli tabanıyla üçlü spor çorap seti.', 'RUNNING', 2, 'corap-seti'],
    ['Termal Spor Matara', 'Uzun sürüşlerde içeceğini serin tutan sızdırmaz matara.', 'CYCLING', 3, 'matara'],
    ['Koşu Bel Çantası', 'Telefonun ve anahtarın için sallanmayan, reflektörlü bel çantası.', 'RUNNING', 4, 'bel-cantasi'],
    ['Padel Topu Seti', 'Üçlü basınçlı padel topu seti.', 'PADEL', 3, null],
    ['Ayarlanabilir Dambıl', 'Ev antrenmanların için kompakt, ağırlığı ayarlanabilir dambıl.', 'FITNESS', 12, 'dambil'],
  ];
  for (const [name, description, sport, pointsCost, img] of rows) await prisma.reward.create({ data: { name, description, sport, pointsCost, imageUrl: img ? `${site}/assets/img/hediye/${img}.webp` : null } });
  console.log(`seeded ${rows.length} rewards`);
}

async function member(email: string, token: string, admin?: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  await prisma.sportConnection.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id, providerAthleteId: `ath-${user.id}`, accessTokenEncrypted: 'x', refreshTokenEncrypted: 'x', tokenExpiresAt: day(-1), connectedAt: day(20) } });
  await prisma.user.update({ where: { id: user.id }, data: { onboardingCompletedAt: new Date() } });
  const act = (offset: number, sport: 'RUNNING' | 'CYCLING' | 'PADEL' | 'FITNESS', status: 'PENDING' | 'ACTIVATED' | 'EXPIRED' | 'INELIGIBLE' | 'REVOKED', reason: string | null = null, purged = false) =>
    prisma.activity.create({ data: { userId: user.id, providerActivityId: purged ? null : `p-${randomUUID()}`, sport, movingTimeSeconds: purged ? null : 2400 + offset * 60, startedAt: purged ? null : new Date(day(offset).setUTCHours(6, 30)), endedAt: purged ? null : new Date(day(offset).setUTCHours(7, 20)), activityDay: dayOnly(offset), status, ineligibilityReason: reason, sourcePurgedAt: purged ? new Date() : null } });
  const pending = await act(0, 'RUNNING', 'PENDING');
  await prisma.pointActivation.create({ data: { activityId: pending.id, tokenHash: createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + 6 * 864e5) } });
  const soon = await act(5, 'PADEL', 'PENDING');
  await prisma.pointActivation.create({ data: { activityId: soon.id, tokenHash: createHash('sha256').update(`${token}-other`).digest('hex'), expiresAt: new Date(Date.now() + 20 * 3600e3) } });
  await act(1, 'FITNESS', 'INELIGIBLE', 'MOVING_TIME_NOT_OVER_1800');
  await act(2, 'CYCLING', 'INELIGIBLE', 'DAILY_LIMIT');
  for (const [i, s] of [[3, 'CYCLING'], [4, 'RUNNING'], [9, 'FITNESS']] as const) {
    const a = await act(i, s, 'ACTIVATED', null, i === 9);
    await prisma.pointLedger.create({ data: { userId: user.id, type: 'ACTIVITY_EARN', amount: 1, activityId: a.id, idempotencyKey: `seed-earn:${a.id}` } });
  }
  await act(12, 'RUNNING', 'EXPIRED', null, true);
  if (admin) await prisma.userAdminRole.upsert({ where: { userId_role: { userId: user.id, role: admin as 'SUPER_ADMIN' } }, update: {}, create: { userId: user.id, role: admin as 'SUPER_ADMIN' } });
  console.log(`seeded member ${user.id}`);
}

const [cmd, ...args] = process.argv.slice(2);
(cmd === 'rewards' ? rewards() : member(args[0], args[1], args[2])).finally(() => prisma.$disconnect());
