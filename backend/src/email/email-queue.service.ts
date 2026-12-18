import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
@Injectable()
export class EmailQueueService{
  constructor(@InjectQueue('email')private readonly queue:Queue){}
  queuePointActivation(input:{userId:string;activityId:string;activationToken:string;expiresAt:Date}){
    return this.queue.add('point-activation',input,{jobId:`point-activation-${input.activityId}`,attempts:5,backoff:{type:'exponential',delay:5000},removeOnComplete:1000});
  }
}
