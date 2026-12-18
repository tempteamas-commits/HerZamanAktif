import { createParamDecorator, ExecutionContext } from '@nestjs/common';
export type AuthenticatedUser={id:string;email:string;status:'ACTIVE'|'SUSPENDED'|'CLOSED';onboardingCompletedAt:Date|null};
export const CurrentUser=createParamDecorator((_data:unknown,ctx:ExecutionContext)=>(ctx.switchToHttp().getRequest() as {user:AuthenticatedUser}).user);
