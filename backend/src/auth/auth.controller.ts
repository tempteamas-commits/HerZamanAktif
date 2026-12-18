import { Body, Controller, Get, HttpException, Logger, Post, Redirect, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { publicAppUrl } from '../common/public-app-url';
import { AppleHandoffStore } from './apple-handoff.store';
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

  /** Redeems the one-time code from the Apple callback. Returns `{ idToken, identity, profile }` once. */
  @Post('apple/exchange')
  async appleExchange(@Body() d: AppleExchangeDto) {
    const result = await this.handoff.take(d.code);
    if (!result) throw new UnauthorizedException('Apple sign-in code is invalid or expired');
    return result;
  }

  @Post('register') register(@Body() d: RegisterDto) { return this.auth.register(d.provider, { ...d, birthDate: new Date(d.birthDate) }); }
  @Post('login') login(@Body() d: LoginDto) { return this.auth.login(d.provider, d.idToken); }
  @Post('refresh') refresh(@Body() d: RefreshDto) { return this.auth.refresh(d.refreshToken); }
  @Post('logout') logout(@Body() d: RefreshDto) { return this.auth.logout(d.refreshToken); }
}
