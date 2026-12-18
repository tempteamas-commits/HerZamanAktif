import { Injectable } from '@nestjs/common';
import { randomBytes, createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { eligibility, istanbulActivityDay, POINT_RULES } from '../points/points.rules';
import type { SportType } from '@prisma/client';
import { EmailQueueService } from '../email/email-queue.service';
import { PointExpiryQueue } from '../points/point-expiry.queue';
import { TokenCryptoService } from '../strava/token-crypto.service';

export type IncomingActivity={providerActivityId:string;providerAthleteId:string;sport:SportType|null;movingTimeSeconds:number;startedAt:Date;endedAt:Date};
@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma:PrismaService,private readonly email:EmailQueueService,private readonly expiry:PointExpiryQueue,private readonly crypto:TokenCryptoService){}
  async ingest(input:IncomingActivity, now=new Date()){
    const providerActivityKey=this.crypto.blindIndex('strava-activity',input.providerActivityId);
    const tombstone=await this.prisma.providerActivityTombstone.findFirst({where:{OR:[{providerActivityKey},{provider:'STRAVA',providerActivityId:input.providerActivityId}]}});
    if(tombstone)return null;
    const existing=await this.prisma.activity.findFirst({where:{OR:[{providerActivityKey},{provider:'STRAVA',providerActivityId:input.providerActivityId}]}});
    if(existing) return existing;
    const providerAthleteKey=this.crypto.blindIndex('strava-athlete',input.providerAthleteId);
    const connection=await this.prisma.sportConnection.findFirst({where:{OR:[{providerAthleteKey},{providerAthleteId:input.providerAthleteId}]}});
    if(!connection || connection.disconnectedAt) return null;
    const check=eligibility({...input,connectedAt:connection.connectedAt});
    const day=istanbulActivityDay(input.endedAt);
    const result=await this.prisma.$transaction(async tx=>{
      const alreadyQualified=check.eligible ? await tx.activity.count({where:{userId:connection.userId,activityDay:new Date(`${day}T00:00:00.000Z`),status:{in:['PENDING','ACTIVATED','EXPIRED','REVOKED']}}}) : 0;
      const earns=check.eligible && alreadyQualified<POINT_RULES.dailyActivityLimit;
      const activity=await tx.activity.create({data:{userId:connection.userId,providerActivityId:input.providerActivityId,providerActivityKey,sport:input.sport,movingTimeSeconds:input.movingTimeSeconds,startedAt:input.startedAt,endedAt:input.endedAt,activityDay:new Date(`${day}T00:00:00.000Z`),status:earns?'PENDING':'INELIGIBLE',ineligibilityReason:earns?null:(check.reason??'DAILY_LIMIT')}});
      if(earns){
        const rawToken=randomBytes(32).toString('base64url');
        const expiresAt=new Date(now.getTime()+POINT_RULES.activationTtlDays*86400000);
        const activation=await tx.pointActivation.create({data:{activityId:activity.id,tokenHash:createHash('sha256').update(rawToken).digest('hex'),deliveryTokenEncrypted:this.crypto.encrypt(rawToken),expiresAt}});
        return {...activity,activationToken:rawToken,activationExpiresAt:expiresAt,activationId:activation.id};
      }
      return activity;
    },{isolationLevel:'Serializable'});
    if('activationToken' in result){
      try{await this.email.queuePointActivation({userId:connection.userId,activityId:result.id,activationToken:result.activationToken,expiresAt:result.activationExpiresAt});await this.prisma.pointActivation.update({where:{activityId:result.id},data:{emailQueuedAt:new Date()}});}catch{/* recovery worker will enqueue */}
      try{await this.expiry.schedule(result.activationId,result.activationExpiresAt);}catch{/* expiry sweeper remains authoritative */}
      const {activationToken:_,activationExpiresAt:__,activationId:___,...activity}=result;
      return activity;
    }
    return result;
  }
  async deleteFromProvider(providerActivityId:string){
    const providerActivityKey=this.crypto.blindIndex('strava-activity',providerActivityId);
    await this.prisma.providerActivityTombstone.upsert({where:{providerActivityKey},create:{provider:'STRAVA',providerActivityId,providerActivityKey},update:{deletedAt:new Date()}});
    return this.invalidate(providerActivityId,'DELETED_BY_PROVIDER');
  }
  async updateFromProvider(providerActivityId:string,patch:{movingTimeSeconds:number;sport:SportType|null;endedAt:Date}){
    const providerActivityKey=this.crypto.blindIndex('strava-activity',providerActivityId);
    const activity=await this.prisma.activity.findFirst({where:{OR:[{providerActivityKey},{provider:'STRAVA',providerActivityId}]}});
    if(!activity)return null;
    const connection=await this.prisma.sportConnection.findUnique({where:{userId:activity.userId}});
    if(!connection)return null;
    const check=eligibility({...patch,connectedAt:connection.connectedAt});
    if(!check.eligible)return this.invalidate(providerActivityId,check.reason??'NO_LONGER_ELIGIBLE',patch);
    return this.prisma.activity.update({where:{id:activity.id},data:{movingTimeSeconds:patch.movingTimeSeconds,sport:patch.sport,endedAt:patch.endedAt,activityDay:new Date(`${istanbulActivityDay(patch.endedAt)}T00:00:00.000Z`)}});
  }
  private async invalidate(providerActivityId:string,reason:string,patch?:{movingTimeSeconds:number;sport:SportType|null;endedAt:Date}){
    return this.prisma.$transaction(async tx=>{
      const providerActivityKey=this.crypto.blindIndex('strava-activity',providerActivityId);
      const activity=await tx.activity.findFirst({where:{OR:[{providerActivityKey},{provider:'STRAVA',providerActivityId}]}});
      if(!activity||activity.status==='REVOKED')return activity;
      const updated=await tx.activity.update({where:{id:activity.id},data:{status:'REVOKED',ineligibilityReason:reason,...(patch?{movingTimeSeconds:patch.movingTimeSeconds,sport:patch.sport,endedAt:patch.endedAt}: {})}});
      if(activity.status==='PENDING')await tx.pointActivation.updateMany({where:{activityId:activity.id,activatedAt:null,expiredAt:null},data:{expiredAt:new Date()}});
      if(activity.status==='ACTIVATED')await tx.pointLedger.create({data:{userId:activity.userId,type:'ACTIVITY_REVERSAL',amount:-1,activityId:activity.id,idempotencyKey:`activity-reversal:${activity.id}`}});
      return updated;
    },{isolationLevel:'Serializable'});
  }
}
