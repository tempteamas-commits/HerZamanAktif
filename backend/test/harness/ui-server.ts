/**
 * LOCAL UI TESTING ONLY — never deployed (test/ is excluded from the production build).
 * Boots the real API with fake Google/Apple verifiers so the web UI's sign-in and registration
 * screens can be exercised end to end without real provider accounts.
 * Fake identity token format: "<GOOGLE|APPLE>:<subject>:<email>".
 *   npx ts-node test/harness/ui-server.ts
 */
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import helmet from 'helmet';
import { AppModule } from '../../src/app.module';
import { IDENTITY_VERIFIERS, IdentityVerifier } from '../../src/auth/auth.types';
import { HttpExceptionFilter } from '../../src/common/http-exception.filter';

if (process.env.NODE_ENV === 'production') throw new Error('The UI test harness must not run in production');
const fake = (provider: 'GOOGLE' | 'APPLE'): IdentityVerifier => ({
  provider,
  async verify(idToken: string) {
    const [p, subject, email] = idToken.split(':');
    if (p !== provider || !subject || !email) throw new Error('bad fake token');
    return { provider, subject, email, emailVerified: true };
  },
});

(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(IDENTITY_VERIFIERS).useValue([fake('GOOGLE'), fake('APPLE')]).compile();
  const app = module.createNestApplication();
  app.use(helmet());
  app.enableCors({ origin: (process.env.CORS_ORIGINS ?? '').split(',').map((x) => x.trim()).filter(Boolean), credentials: true, methods: ['GET', 'POST', 'PATCH', 'DELETE'] });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.listen(Number(process.env.PORT ?? 3000));
  console.log('UI test harness listening (fake identity verifiers)');
})();
