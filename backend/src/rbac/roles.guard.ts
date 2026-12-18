import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/current-user.decorator';
import { ROLES_KEY } from './roles';
@Injectable()
export class RolesGuard implements CanActivate{
  constructor(private readonly reflector:Reflector,private readonly prisma:PrismaService){}
  async canActivate(ctx:ExecutionContext){
    const required=this.reflector.getAllAndOverride<AdminRole[]>(ROLES_KEY,[ctx.getHandler(),ctx.getClass()])??[];
    if(!required.length)return true;
    const user=(ctx.switchToHttp().getRequest() as {user:AuthenticatedUser}).user;
    const roles=await this.prisma.userAdminRole.findMany({where:{userId:user.id},select:{role:true}});
    if(roles.some(x=>x.role==='SUPER_ADMIN'||required.includes(x.role)))return true;
    throw new ForbiddenException('Insufficient admin permission');
  }
}
