import { Controller, Get,ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from './prisma/prisma.service';import { ConfigService } from '@nestjs/config';import Redis from 'ioredis';
@ApiTags('health')
@Controller('health')
export class HealthController {constructor(private readonly prisma:PrismaService,private readonly config:ConfigService){}@Get() get() { return { status: 'ok' }; }@Get('ready')async ready(){try{await this.prisma.$queryRaw`SELECT 1`;const redis=new Redis(this.config.get('REDIS_URL')??'redis://localhost:6379',{lazyConnect:true,maxRetriesPerRequest:1});await redis.connect();await redis.ping();redis.disconnect();return{status:'ready',database:'up',redis:'up'};}catch{throw new ServiceUnavailableException('Dependency unavailable');}}}
