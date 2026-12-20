import { Body, Controller, Get, HttpException, Logger, Post, Redirect, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { publicAppUrl } from '../common/public-app-url';
import { AppleHandoffStore } from './apple-handoff.store';
import { checkAuthConfig } from './auth-config';
import { AppleWebAuthService } from './apple-web-auth.service';
import { LoginDto, RefreshDto, RegisterDto } from './auth.dto';
import { AuthService } from './auth.service';

class AppleCallbackDto { @IsOptional() @IsString() code?: string; @IsOptional() @IsString() id_token?: string; @IsOptional() @IsString() state?: string; @IsOptional() @IsString() user?: string; @IsOptional() @IsString() error?: string; }
class AppleExchangeDto { @IsString() @IsNotEmpty() @MaxLength(100) code!: string; }

@Throttle({ default: { limit: 10, ttl: 60000 } })
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly log = new Logger(AuthController.name);
  constructor(private readonly auth: AuthService, private readonly apple: AppleWebAuthService, private readonly handoff: AppleHandoffStore, private readonly config: ConfigService) {}

  private providerCache?: { value: { google: { enabled: boolean; clientId: string | null }; apple: { enabled: boolean } }; until: number };

  /**
   * Public: which sign-in methods this API can serve, and the Google client ID the site must use
   * (the same value the API checks tokens against, so the two cannot drift apart). No secrets.
   */
  @Get('providers') @Throttle({ default: { limit: 120, ttl: 60000 } })
  providers() {
    if (this.providerCache && this.providerCache.until > Date.now()) return this.providerCache.value;
    const env = Object.fromEntries(['GOOGLE_CLIENT_ID', 'APPLE_CLIENT_ID', 'APPLE_TEAM_ID', 'APPLE_KEY_ID', 'APPLE_PRIVATE_KEY_PATH', 'APPLE_REDIRECT_URI'].map((n) => [n, this.config.get<string>(n)]));
    const check = checkAuthConfig(env);
    const google = check.google.state === 'configured';
    const value = { google: { enabled: google, clientId: google ? env.GOOGLE_CLIENT_ID!.trim() : null }, apple: { enabled: check.apple.state === 'configured' } };
    this.providerCache = { value, until: Date.now() + 60_000 };
    return value;
  }

  @Get('apple/authorize') appleAuthorize() { return this.apple.authorizationUrl(); }

  /**
   * Apple's form_post lands the browser here. It is always sent back to the site's sign-in page:
   * `#apple=<one-time code>` on success, `#apple-hata=<reason>` otherwise.
   */
  @Post('apple/callback') @Redirect()
  async appleCallback(@Body() d: AppleCallbackDto) {
    const back = (fragment: Record<string, string>) => ({ url: publicAppUrl(this.config, 'login', { fragment }), statusCode: 303 });
    if (d.error === 'user_cancelled_authorize') return back({ 'apple-hata': 'iptal' });
    try {
      const result = await this.apple.callback(d);
      return back({ apple: await this.handoff.put(result) });
    } catch (e) {
      this.log.warn({ msg: 'Apple callback rejected', status: e instanceof HttpException ? e.getStatus() : 500 });
      return back({ 'apple-hata': 'genel' });
    }
  }

  /** Redeems the one-time code from the Apple callback. Returns `{ identityTicket, identity, profile }` once. */
  @Post('apple/exchange')
  async appleExchange(@Body() d: AppleExchangeDto) {
    const result = await this.handoff.take(d.code);
    if (!result) throw new UnauthorizedException('Apple sign-in code is invalid or expired');
    return result;
  }

  @Post('register') register(@Body() d: RegisterDto) { return this.auth.register(d.provider, { ...d, birthDate: new Date(d.birthDate) }); }
  @Post('login') login(@Body() d: LoginDto) { return this.auth.login(d.provider, { idToken: d.idToken, identityTicket: d.identityTicket }); }
  @Post('refresh') refresh(@Body() d: RefreshDto) { return this.auth.refresh(d.refreshToken); }
  @Post('logout') logout(@Body() d: RefreshDto) { return this.auth.logout(d.refreshToken); }
}
