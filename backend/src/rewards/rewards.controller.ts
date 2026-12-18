import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
@ApiTags('rewards') @Controller('rewards')
export class RewardsController{
  constructor(private readonly prisma:PrismaService){}
  @Get() list(){return this.prisma.reward.findMany({where:{status:'ACTIVE'},orderBy:{createdAt:'desc'}});}
  @Get(':id') async get(@Param('id') id:string){const reward=await this.prisma.reward.findFirst({where:{id,status:'ACTIVE'}});if(!reward)throw new NotFoundException('Reward not found');return reward;}
}
