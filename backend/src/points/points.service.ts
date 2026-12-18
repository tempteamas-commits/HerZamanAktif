import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PointsService {
  constructor(private readonly prisma: PrismaService) {}
  balance(userId:string) { return this.prisma.pointLedger.aggregate({ where:{userId}, _sum:{amount:true} }); }
  async activate(userId:string, rawToken:string, now=new Date()) {
    const tokenHash=createHash('sha256').update(rawToken).digest('hex');
    return this.prisma.$transaction(async tx => {
      const right=await tx.pointActivation.findUnique({ where:{tokenHash}, include:{activity:true} });
      if (!right || right.activity.userId!==userId) throw new NotFoundException('Activation not found');
      if (right.activatedAt) throw new ConflictException('Activation already used');
      if (right.activity.status!=='PENDING') throw new ConflictException('Activation is no longer eligible');
      if (right.expiresAt<=now) throw new ConflictException('Activation expired');
      await tx.pointActivation.update({ where:{id:right.id}, data:{activatedAt:now} });
      await tx.activity.update({ where:{id:right.activityId}, data:{status:'ACTIVATED'} });
      return tx.pointLedger.create({data:{userId,type:'ACTIVITY_EARN',amount:1,activityId:right.activityId,idempotencyKey:`activity-earn:${right.activityId}`}});
    });
  }
}
