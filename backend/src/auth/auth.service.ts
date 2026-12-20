import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { IDENTITY_VERIFIERS, IdentityVerifier } from './auth.types';
import type { SportType } from '@prisma/client';
import { createHash,randomBytes } from 'crypto';
import { IdentityTicketService } from './identity-ticket.service';

/** A sign-in proof: the provider's ID token, or a server-issued identity ticket (Apple web flow). Exactly one. */
export type IdentityProof={idToken?:string;identityTicket?:string};

export type RegisterInput=IdentityProof&{firstName:string;lastName:string;birthDate:Date;phone:string;city:string;sports:SportType[]};
@Injectable()
export class AuthService{
  constructor(private readonly prisma:PrismaService,private readonly jwt:JwtService,@Inject(IDENTITY_VERIFIERS) private readonly verifiers:IdentityVerifier[],private readonly tickets:IdentityTicketService){}
  private async identify(provider:'GOOGLE'|'APPLE',proof:IdentityProof){
    if(!!proof.idToken===!!proof.identityTicket)throw new BadRequestException('Send exactly one of idToken or identityTicket');
    if(proof.identityTicket)return this.tickets.verify(proof.identityTicket,provider);
    const verifier=this.verifiers.find((v:any)=>v.provider===provider);
    if(!verifier) throw new BadRequestException(`${provider} verifier is not configured`);
    return verifier.verify(proof.idToken!);
  }
  async register(provider:'GOOGLE'|'APPLE',input:RegisterInput){
    const identity=await this.identify(provider,input);
    if(!identity.emailVerified) throw new UnauthorizedException('Verified email required');
    const age=new Date().getUTCFullYear()-input.birthDate.getUTCFullYear()-((new Date().getUTCMonth()<input.birthDate.getUTCMonth()||new Date().getUTCMonth()===input.birthDate.getUTCMonth()&&new Date().getUTCDate()<input.birthDate.getUTCDate())?1:0);
    if(age<18) throw new BadRequestException('Minimum age is 18');
    // Already registered with this provider identity: the client should log in instead of registering again.
    const existing=await this.prisma.authIdentity.findUnique({where:{provider_providerSubject:{provider:identity.provider,providerSubject:identity.subject}}});
    if(existing)throw new ConflictException('Account already registered');
    let user;
    try{user=await this.prisma.user.create({data:{email:identity.email,firstName:input.firstName,lastName:input.lastName,birthDate:input.birthDate,phone:input.phone,city:input.city,sports:input.sports,authIdentities:{create:{provider:identity.provider,providerSubject:identity.subject}}}});}
    catch(error){if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2002')throw new ConflictException('Email already registered with another sign-in method');throw error;}
    return {...await this.issueSession(user.id),user};
  }
  async login(provider:'GOOGLE'|'APPLE',proof:IdentityProof|string){
    const identity=await this.identify(provider,typeof proof==='string'?{idToken:proof}:proof);
    const auth=await this.prisma.authIdentity.findUnique({where:{provider_providerSubject:{provider,providerSubject:identity.subject}},include:{user:true}});
    // 404 is safe here: it needs a provider-signed token for this identity, so it cannot enumerate accounts.
    if(!auth)throw new NotFoundException('Account not registered');
    if(auth.user.status!=='ACTIVE')throw new ForbiddenException('Account is not active');
    return {...await this.issueSession(auth.userId),user:auth.user};
  }
  async refresh(rawToken:string){
    const hash=this.hash(rawToken),now=new Date(),nextToken=randomBytes(48).toString('base64url');
    const result=await this.prisma.$transaction(async tx=>{const session=await tx.authSession.findUnique({where:{tokenHash:hash},include:{user:true}});if(!session)return{error:'Invalid refresh token'};if(session.revokedAt){await tx.authSession.updateMany({where:{userId:session.userId,revokedAt:null},data:{revokedAt:now}});return{error:'Refresh token reuse detected'};}if(session.expiresAt<=now||session.user.status!=='ACTIVE'){await tx.authSession.update({where:{id:session.id},data:{revokedAt:now}});return{error:'Refresh token expired or account inactive'};}await tx.authSession.update({where:{id:session.id},data:{revokedAt:now,lastUsedAt:now}});await tx.authSession.create({data:{userId:session.userId,tokenHash:this.hash(nextToken),expiresAt:new Date(now.getTime()+30*86400000)}});return{userId:session.userId};},{isolationLevel:'Serializable'});
    if('error'in result)throw new UnauthorizedException(result.error);
    return{accessToken:await this.jwt.signAsync({sub:result.userId}),refreshToken:nextToken};
  }
  async logout(rawToken:string){const tokenHash=this.hash(rawToken);await this.prisma.authSession.updateMany({where:{tokenHash,revokedAt:null},data:{revokedAt:new Date()}});return{loggedOut:true};}
  private async issueSession(userId:string){const refreshToken=randomBytes(48).toString('base64url');await this.prisma.authSession.create({data:{userId,tokenHash:this.hash(refreshToken),expiresAt:new Date(Date.now()+30*86400000)}});return{accessToken:await this.jwt.signAsync({sub:userId}),refreshToken};}
  private hash(value:string){return createHash('sha256').update(value).digest('hex');}
}
