import { ConflictException, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { TokenCryptoService } from './token-crypto.service';
type TokenResponse={access_token:string;refresh_token:string;expires_at:number;athlete:{id:number}};
@Injectable()
export class StravaService{
  constructor(private readonly config:ConfigService,private readonly jwt:JwtService,private readonly prisma:PrismaService,private readonly crypto:TokenCryptoService){}
  status(){return{configured:Boolean(this.config.get('STRAVA_CLIENT_ID')&&this.config.get('STRAVA_CLIENT_SECRET')&&this.config.get('STRAVA_REDIRECT_URI')&&this.config.get('DATA_ENCRYPTION_KEY')),liveVerified:false};}
  async authorizationUrl(userId:string){
    const clientId=this.require('STRAVA_CLIENT_ID');const redirectUri=this.require('STRAVA_REDIRECT_URI');
    const state=await this.jwt.signAsync({sub:userId,purpose:'strava-connect'},{expiresIn:'10m'});
    const url=new URL('https://www.strava.com/oauth/authorize');url.search=new URLSearchParams({client_id:clientId,redirect_uri:redirectUri,response_type:'code',approval_prompt:'auto',scope:'read,activity:read_all',state}).toString();return{url:url.toString()};
  }
  async connect(code:string,state:string){
    let payload:{sub?:string;purpose?:string};try{payload=await this.jwt.verifyAsync(state);}catch{throw new UnauthorizedException('Invalid OAuth state');}
    if(!payload.sub||payload.purpose!=='strava-connect')throw new UnauthorizedException('Invalid OAuth state');
    const body=new URLSearchParams({client_id:this.require('STRAVA_CLIENT_ID'),client_secret:this.require('STRAVA_CLIENT_SECRET'),code,grant_type:'authorization_code'});
    const response=await fetch('https://www.strava.com/oauth/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body});
    if(!response.ok)throw new UnauthorizedException('Strava authorization failed');
    const token=await response.json() as TokenResponse;
    try{return await this.prisma.$transaction(async tx=>{const athleteId=String(token.athlete.id),providerAthleteKey=this.crypto.blindIndex('strava-athlete',athleteId);const claimed=await tx.sportConnection.findFirst({where:{OR:[{providerAthleteKey},{providerAthleteId:athleteId}]}});if(claimed&&claimed.userId!==payload.sub)throw new ConflictException('Strava account is already connected to another Club account');const connection=await tx.sportConnection.upsert({where:{userId:payload.sub!},create:{userId:payload.sub!,providerAthleteId:athleteId,providerAthleteKey,accessTokenEncrypted:this.crypto.encrypt(token.access_token),refreshTokenEncrypted:this.crypto.encrypt(token.refresh_token),tokenExpiresAt:new Date(token.expires_at*1000)},update:{providerAthleteId:athleteId,providerAthleteKey,accessTokenEncrypted:this.crypto.encrypt(token.access_token),refreshTokenEncrypted:this.crypto.encrypt(token.refresh_token),tokenExpiresAt:new Date(token.expires_at*1000),connectedAt:new Date(),disconnectedAt:null}});await tx.user.update({where:{id:payload.sub!},data:{onboardingCompletedAt:new Date()}});return connection;});}catch(error:any){if(error instanceof ConflictException)throw error;if(error?.code==='P2002')throw new ConflictException('Club account or Strava account is already connected');throw error;}
  }
  async disconnect(userId:string){const connection=await this.prisma.sportConnection.findUnique({where:{userId}});if(!connection||connection.disconnectedAt)return connection;const accessToken=this.crypto.decrypt(connection.accessTokenEncrypted);const response=await fetch('https://www.strava.com/oauth/deauthorize',{method:'POST',headers:{authorization:`Bearer ${accessToken}`}});if(!response.ok)throw new ServiceUnavailableException('Strava deauthorization failed; connection was not removed');const now=new Date();return this.prisma.$transaction(async tx=>{const updated=await tx.sportConnection.update({where:{userId},data:{disconnectedAt:now,providerAthleteId:null,providerAthleteKey:null,accessTokenEncrypted:'REVOKED',refreshTokenEncrypted:'REVOKED'}});await tx.activity.updateMany({where:{userId,provider:'STRAVA',sourcePurgedAt:null},data:{providerActivityId:null,providerActivityKey:null,movingTimeSeconds:null,startedAt:null,endedAt:null,sourcePurgedAt:now}});return updated;});}
  verifyWebhook(mode?:string,token?:string,challenge?:string){if(mode!=='subscribe'||token!==this.require('STRAVA_WEBHOOK_VERIFY_TOKEN')||!challenge)throw new UnauthorizedException('Invalid webhook verification');return{'hub.challenge':challenge};}
  validateEventSubscription(subscriptionId:number){const expected=this.require('STRAVA_SUBSCRIPTION_ID');if(String(subscriptionId)!==expected)throw new UnauthorizedException('Unknown Strava subscription');}
  private require(name:string){const value=this.config.get<string>(name);if(!value)throw new ServiceUnavailableException(`${name} is not configured`);return value;}
}
