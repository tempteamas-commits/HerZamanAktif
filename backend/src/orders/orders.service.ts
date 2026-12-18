import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OrdersService{
  constructor(private readonly prisma:PrismaService){}
  list(userId:string){return this.prisma.order.findMany({where:{userId},include:{reward:true},orderBy:{createdAt:'desc'}});}
  async get(userId:string,orderId:string){const order=await this.prisma.order.findFirst({where:{id:orderId,userId},include:{reward:true}});if(!order)throw new NotFoundException('Order not found');return order;}
  create(userId:string,rewardId:string,addressId:string,idempotencyKey:string){
    return this.prisma.$transaction(async tx=>{
      const ledgerKey=`order:${userId}:${idempotencyKey}`;
      const prior=await tx.pointLedger.findUnique({where:{idempotencyKey:ledgerKey},include:{order:true}}); if(prior?.order)return prior.order;
      const [reward,address,balance]=await Promise.all([tx.reward.findFirst({where:{id:rewardId,status:'ACTIVE'}}),tx.address.findFirst({where:{id:addressId,userId}}),tx.pointLedger.aggregate({where:{userId},_sum:{amount:true}})]);
      if(!reward)throw new NotFoundException('Reward not found'); if(!address)throw new NotFoundException('Address not found');
      if((balance._sum.amount??0)<reward.pointsCost)throw new ConflictException('Insufficient points');
      const order=await tx.order.create({data:{userId,rewardId,addressId,pointsSpent:reward.pointsCost,shippingAddress:{title:address.title,recipientName:address.recipientName,phone:address.phone,city:address.city,district:address.district,line1:address.line1,postalCode:address.postalCode}}});
      await tx.pointLedger.create({data:{userId,type:'ORDER_SPEND',amount:-reward.pointsCost,orderId:order.id,idempotencyKey:ledgerKey}});
      return order;
    },{isolationLevel:'Serializable'});
  }
  cancel(userId:string,orderId:string){
    return this.prisma.$transaction(async tx=>{
      const order=await tx.order.findFirst({where:{id:orderId,userId}}); if(!order)throw new NotFoundException('Order not found');
      if(['SHIPPED','DELIVERED'].includes(order.status))throw new ConflictException('Shipped orders cannot be cancelled');
      if(order.status==='CANCELLED')return order;
      const updated=await tx.order.update({where:{id:order.id},data:{status:'CANCELLED',cancelledAt:new Date()}});
      await tx.pointLedger.create({data:{userId,type:'ORDER_REFUND',amount:order.pointsSpent,orderId:order.id,idempotencyKey:`order-refund:${order.id}`}});
      return updated;
    },{isolationLevel:'Serializable'});
  }
}
