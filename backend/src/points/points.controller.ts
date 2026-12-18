import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { PointsService } from './points.service';
import { CurrentUser, AuthenticatedUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OnboardingGuard } from '../auth/onboarding.guard';
class ActivateDto { @IsString() token!:string; }
@ApiTags('points') @UseGuards(JwtAuthGuard,OnboardingGuard) @Controller('me/points')
export class PointsController {
  constructor(private readonly points:PointsService) {}
  @Get('balance') balance(@CurrentUser() user:AuthenticatedUser){ return this.points.balance(user.id); }
  @Post('activate') activate(@CurrentUser() user:AuthenticatedUser,@Body() dto:ActivateDto){ return this.points.activate(user.id,dto.token); }
}
