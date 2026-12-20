import { Module } from '@nestjs/common';
import { AppleWebAuthService } from './apple-web-auth.service';
import { AppleHandoffStore } from './apple-handoff.store';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { IDENTITY_VERIFIERS } from './auth.types';
import { AuthController } from './auth.controller';
import { JwtAuthGuard } from './jwt-auth.guard';
import { AppleIdentityVerifier,GoogleIdentityVerifier } from './oidc-verifiers';
import { OnboardingGuard } from './onboarding.guard';
import { IdentityTicketService } from './identity-ticket.service';
import { ConfigModule,ConfigService } from '@nestjs/config';
@Module({imports:[JwtModule.registerAsync({global:true,imports:[ConfigModule],inject:[ConfigService],useFactory:(config:ConfigService)=>({secret:config.getOrThrow<string>('JWT_SECRET'),signOptions:{expiresIn:'15m'}})})],providers:[AuthService,IdentityTicketService,AppleWebAuthService,AppleHandoffStore,JwtAuthGuard,OnboardingGuard,GoogleIdentityVerifier,AppleIdentityVerifier,{provide:IDENTITY_VERIFIERS,useFactory:(google:GoogleIdentityVerifier,apple:AppleIdentityVerifier)=>[google,apple],inject:[GoogleIdentityVerifier,AppleIdentityVerifier]}],controllers:[AuthController],exports:[AuthService,JwtAuthGuard,OnboardingGuard]}) export class AuthModule{}
