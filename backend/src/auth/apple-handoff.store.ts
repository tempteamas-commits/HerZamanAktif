import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import Redis from 'ioredis';

/**
 * Apple posts its result (form_post) to the API, but the member's session lives on the static site.
 * The verified result is parked here under a random one-time code for a short time; the site
 * redeems it once with POST /auth/apple/exchange. No identity token ever travels in a URL.
 */
@Injectable()
export class AppleHandoffStore implements OnModuleDestroy {
  static readonly TTL_SECONDS = 120;
  private client?: Redis;
  constructor(private readonly config: ConfigService) {}

  private redis() {
    this.client ??= new Redis(this.config.get('REDIS_URL') ?? 'redis://localhost:6379', { maxRetriesPerRequest: 2 });
    return this.client;
  }

  async put(value: unknown) {
    const code = randomBytes(32).toString('base64url');
    await this.redis().set(this.key(code), JSON.stringify(value), 'EX', AppleHandoffStore.TTL_SECONDS);
    return code;
  }

  /** Single use: the value is deleted as it is read. */
  async take<T>(code: string): Promise<T | null> {
    if (!/^[A-Za-z0-9_-]{20,100}$/.test(code)) return null;
    const raw = await this.redis().getdel(this.key(code));
    return raw ? (JSON.parse(raw) as T) : null;
  }

  private key(code: string) { return `apple-handoff:${code}`; }
  async onModuleDestroy() { await this.client?.quit().catch(() => undefined); }
}
