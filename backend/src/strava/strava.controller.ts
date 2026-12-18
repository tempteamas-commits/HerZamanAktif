import { Body, ConflictException, Controller, Delete, Get, Logger, Post, Query, Redirect, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser, AuthenticatedUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { publicAppUrl } from '../common/public-app-url';
import { StravaService } from './strava.service';
import { StravaWebhookQueue } from './strava-webhook.queue';
import { StravaWebhookDto } from './strava-webhook.dto';

@ApiTags('strava')
@Controller('strava')
export class StravaController {
  private readonly log = new Logger(StravaController.name);
  constructor(private readonly strava: StravaService, private readonly webhooks: StravaWebhookQueue, private readonly config: ConfigService) {}

  @Get('status') status() { return this.strava.status(); }

  @Get('connect') @UseGuards(JwtAuthGuard)
  connect(@CurrentUser() u: AuthenticatedUser) { return this.strava.authorizationUrl(u.id); }

  /**
   * Strava sends the member's browser here. The browser must land back on the site, never on a JSON page:
   * the outcome travels as `?strava=` (bagli | hata) and, on failure, a coarse reason code.
   */
  @Get('callback') @Redirect()
  async callback(@Query('code') code?: string, @Query('state') state?: string, @Query('scope') scope?: string, @Query('error') error?: string) {
    const back = (strava: string, neden?: string) => ({ url: publicAppUrl(this.config, 'account', { query: neden ? { strava, neden } : { strava } }), statusCode: 303 });
    if (error) return back('hata', 'iptal');
    if (!code || !state) return back('hata', 'eksik');
    // Members can untick the activity permission on Strava's screen; without it no activity can ever arrive.
    if (scope !== undefined && !scope.split(',').some((s) => s === 'activity:read' || s === 'activity:read_all')) return back('hata', 'izin');
    try {
      await this.strava.connect(code, state);
      return back('bagli');
    } catch (e) {
      if (e instanceof ConflictException) return back('hata', 'baska-hesap');
      this.log.warn({ msg: 'Strava connect failed', status: (e as { status?: number })?.status });
      return back('hata', 'genel');
    }
  }

  @Delete('connection') @UseGuards(JwtAuthGuard)
  disconnect(@CurrentUser() u: AuthenticatedUser) { return this.strava.disconnect(u.id); }

  @Get('webhook')
  verify(@Query('hub.mode') mode: string, @Query('hub.verify_token') token: string, @Query('hub.challenge') challenge: string) { return this.strava.verifyWebhook(mode, token, challenge); }

  @Post('webhook')
  async webhook(@Body() event: StravaWebhookDto) { this.strava.validateEventSubscription(event.subscription_id); await this.webhooks.enqueue(event); return { received: true }; }
}
