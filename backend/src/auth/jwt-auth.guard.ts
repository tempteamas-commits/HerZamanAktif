import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtAuthGuard implements CanActivate{
  constructor(private readonly jwt:JwtService,private readonly prisma:PrismaService){}
  async canActivate(ctx:ExecutionContext){
    const request=ctx.switchToHttp().getRequest<{headers:{authorization?:string};user?:unknown}>();
    const [kind,token]=request.headers.authorization?.split(' ')??[];
    if(kind!=='Bearer'||!token)throw new UnauthorizedException('Bearer token required');
    let payload:{sub?:string};
    try{payload=await this.jwt.verifyAsync(token);}catch{throw new UnauthorizedException('Invalid or expired token');}
    if(!payload.sub)throw new UnauthorizedException('Invalid token subject');
    const user=await this.prisma.user.findUnique({where:{id:payload.sub},select:{id:true,email:true,status:true,onboardingCompletedAt:true}});
    if(!user||user.status!=='ACTIVE')throw new UnauthorizedException('Account is not active');
    request.user=user;
    return true;
  }
}
