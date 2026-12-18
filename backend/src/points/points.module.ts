import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PointsService } from './points.service';
import { PointsController } from './points.controller';
import { PointExpiryQueue } from './point-expiry.queue';import { PointExpiryProcessor } from './point-expiry.processor';
import { PointExpirySweepProcessor,PointExpirySweepScheduler } from './point-expiry-sweep';
@Module({imports:[BullModule.registerQueue({name:'point-expiry'},{name:'point-expiry-sweep'})],providers:[PointsService,PointExpiryQueue,PointExpiryProcessor,PointExpirySweepProcessor,PointExpirySweepScheduler],controllers:[PointsController],exports:[PointsService,PointExpiryQueue]}) export class PointsModule {}
