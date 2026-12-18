import { BadRequestException, Body, Controller, Get, Headers, Param, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { OrdersService } from './orders.service';
import { CurrentUser, AuthenticatedUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OnboardingGuard } from '../auth/onboarding.guard';
class CreateOrderDto{@IsString() rewardId!:string;@IsString() addressId!:string;}
@ApiTags('orders') @UseGuards(JwtAuthGuard,OnboardingGuard) @Controller('me/orders')
export class OrdersController{
  constructor(private readonly orders:OrdersService){}
  @Get() list(@CurrentUser()u:AuthenticatedUser){return this.orders.list(u.id);}
  @Get(':orderId') get(@CurrentUser()u:AuthenticatedUser,@Param('orderId')o:string){return this.orders.get(u.id,o);}
  @Post() create(@CurrentUser()u:AuthenticatedUser,@Body()d:CreateOrderDto,@Headers('idempotency-key')k?:string){if(!k||k.length>128)throw new BadRequestException('Idempotency-Key header required and must be at most 128 characters');return this.orders.create(u.id,d.rewardId,d.addressId,k);}
  @Post(':orderId/cancel') cancel(@CurrentUser()u:AuthenticatedUser,@Param('orderId')o:string){return this.orders.cancel(u.id,o);}
}
