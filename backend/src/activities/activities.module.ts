import { Module } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { EmailModule } from '../email/email.module';
import { PointsModule } from '../points/points.module';
@Module({imports:[EmailModule,PointsModule],providers:[ActivitiesService],exports:[ActivitiesService]}) export class ActivitiesModule {}
