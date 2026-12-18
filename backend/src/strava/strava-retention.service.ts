import { InjectQueue,Processor,WorkerHost } from '@nestjs/bullmq';
import { Injectable,OnModuleInit } from '@nestjs/common';
import { Job,Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { TokenCryptoService } from './token-crypto.service';

@Injectable()
export class StravaRetentionService{
  constructor(private readonly prisma:PrismaService,private readonly crypto:TokenCryptoService){}

  async purge(now=new Date()){
    const cutoff=new Date(now.getTime()-7*24*60*60*1000);
    const [activities,tombstones,connections]=await Promise.all([
      this.prisma.activity.findMany({where:{provider:'STRAVA',sourcePurgedAt:null,observedAt:{lte:cutoff},status:{not:'PENDING'}},select:{id:true,providerActivityId:true,providerActivityKey:true},take:500}),
      this.prisma.providerActivityTombstone.findMany({where:{deletedAt:{lte:cutoff},providerActivityId:{not:null}},select:{id:true,providerActivityId:true,providerActivityKey:true},take:500}),
      this.prisma.sportConnection.findMany({where:{connectedAt:{lte:cutoff},disconnectedAt:null,providerAthleteId:{not:null}},select:{id:true,providerAthleteId:true,providerAthleteKey:true},take:500}),
    ]);
    await this.prisma.$transaction(async tx=>{
      for(const activity of activities)await tx.activity.update({where:{id:activity.id},data:{providerActivityKey:activity.providerActivityKey??(activity.providerActivityId?this.crypto.blindIndex('strava-activity',activity.providerActivityId):undefined),providerActivityId:null,movingTimeSeconds:null,startedAt:null,endedAt:null,sourcePurgedAt:now}});
      for(const tombstone of tombstones)await tx.providerActivityTombstone.update({where:{id:tombstone.id},data:{providerActivityKey:tombstone.providerActivityKey??(tombstone.providerActivityId?this.crypto.blindIndex('strava-activity',tombstone.providerActivityId):undefined),providerActivityId:null}});
      for(const connection of connections)await tx.sportConnection.update({where:{id:connection.id},data:{providerAthleteKey:connection.providerAthleteKey??(connection.providerAthleteId?this.crypto.blindIndex('strava-athlete',connection.providerAthleteId):undefined),providerAthleteId:null}});
    });
    return{activities:activities.length,tombstones:tombstones.length,connections:connections.length};
  }
}

@Injectable()
export class StravaRetentionScheduler implements OnModuleInit{
  constructor(@InjectQueue('strava-retention')private readonly queue:Queue){}
  async onModuleInit(){await this.queue.add('purge',{}, {jobId:'strava-retention',repeat:{every:24*60*60*1000},removeOnComplete:true,removeOnFail:100});}
}

@Processor('strava-retention')
export class StravaRetentionProcessor extends WorkerHost{
  constructor(private readonly retention:StravaRetentionService){super();}
  process(_job:Job){return this.retention.purge();}
}
