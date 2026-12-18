import { Module } from '@nestjs/common';
import { ConfigModule,ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from './prisma/prisma.module';
import { ActivitiesModule } from './activities/activities.module';
import { PointsModule } from './points/points.module';
import { RewardsModule } from './rewards/rewards.module';
import { OrdersModule } from './orders/orders.module';
import { HealthController } from './health.controller';
import { AuthModule } from './auth/auth.module';
import { EmailModule } from './email/email.module';
import { AdminModule } from './admin/admin.module';
import { StravaModule } from './strava/strava.module';
import { UsersModule } from './users/users.module';
import { ThrottlerModule,ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { StorageModule } from './storage/storage.module';
import { CryptoModule } from './security/crypto.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ttl:60000,limit:120}]),
    BullModule.forRootAsync({inject:[ConfigService],useFactory:(config:ConfigService)=>({connection:{url:config.get('REDIS_URL')??'redis://localhost:6379'}})}),
    PrismaModule, CryptoModule, StorageModule, AuthModule, EmailModule, ActivitiesModule, PointsModule, RewardsModule, OrdersModule, AdminModule, StravaModule, UsersModule,
  ],
  controllers: [HealthController],
  providers:[{provide:APP_GUARD,useClass:ThrottlerGuard}],
})
export class AppModule {}
