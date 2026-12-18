import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { EmailQueueService } from './email-queue.service';
import { EmailProcessor } from './email.processor';
import { EmailRecoveryProcessor } from './email-recovery.processor';import { EmailRecoveryScheduler } from './email-recovery.service';
@Module({imports:[BullModule.registerQueue({name:'email'},{name:'email-recovery'})],providers:[EmailQueueService,EmailProcessor,EmailRecoveryProcessor,EmailRecoveryScheduler],exports:[EmailQueueService]})export class EmailModule{}
