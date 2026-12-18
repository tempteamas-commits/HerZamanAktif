import { BadGatewayException,BadRequestException,Injectable,ServiceUnavailableException,UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { readFile } from 'fs/promises';
import { importPKCS8,SignJWT } from 'jose';
import { randomBytes } from 'crypto';
import { AppleIdentityVerifier } from './oidc-verifiers';

type AppleState={purpose?:string;nonce?:string};
type AppleTokenResponse={id_token?:string;access_token?:string;refresh_token?:string;error?:string};

@Injectable()
export class AppleWebAuthService{
  constructor(private readonly config:ConfigService,private readonly jwt:JwtService,private readonly verifier:AppleIdentityVerifier){}

  async authorizationUrl(){
    const nonce=randomBytes(24).toString('base64url');
    const state=await this.jwt.signAsync({purpose:'apple-web-auth',nonce},{expiresIn:'10m'});
    const url=new URL('https://appleid.apple.com/auth/authorize');
    url.search=new URLSearchParams({client_id:this.require('APPLE_CLIENT_ID'),redirect_uri:this.require('APPLE_REDIRECT_URI'),response_type:'code id_token',response_mode:'form_post',scope:'name email',state,nonce}).toString();
    return{url:url.toString()};
  }

  async callback(input:{code?:string;id_token?:string;state?:string;user?:string;error?:string}){
    if(input.error)throw new UnauthorizedException(`Apple authorization failed: ${input.error}`);
    if(!input.code||!input.state)throw new BadRequestException('Apple code and state are required');
    let state:AppleState;try{state=await this.jwt.verifyAsync(input.state);}catch{throw new UnauthorizedException('Invalid or expired Apple state');}
    if(state.purpose!=='apple-web-auth'||!state.nonce)throw new UnauthorizedException('Invalid Apple state');
    const token=await this.exchangeCode(input.code);
    if(!token.id_token)throw new BadGatewayException('Apple token response did not include an identity token');
    const identity=await this.verifier.verify(token.id_token,state.nonce);
    let profile:{firstName?:string;lastName?:string;email?:string}={};
    if(input.user){try{const parsed=JSON.parse(input.user) as {name?:{firstName?:string;lastName?:string};email?:string};profile={firstName:parsed.name?.firstName,lastName:parsed.name?.lastName,email:parsed.email};}catch{throw new BadRequestException('Invalid Apple user payload');}}
    return{idToken:token.id_token,identity:{email:identity.email,emailVerified:identity.emailVerified},profile};
  }

  private async exchangeCode(code:string){
    const body=new URLSearchParams({client_id:this.require('APPLE_CLIENT_ID'),client_secret:await this.clientSecret(),code,grant_type:'authorization_code',redirect_uri:this.require('APPLE_REDIRECT_URI')});
    const response=await fetch('https://appleid.apple.com/auth/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body});
    const result=await response.json().catch(()=>({})) as AppleTokenResponse;
    if(!response.ok||result.error)throw new UnauthorizedException('Apple authorization code exchange failed');
    return result;
  }

  private async clientSecret(){
    let pem:string;try{pem=await readFile(this.require('APPLE_PRIVATE_KEY_PATH'),'utf8');}catch{throw new ServiceUnavailableException('Apple private key is not available');}
    let key;try{key=await importPKCS8(pem,'ES256');}catch{throw new ServiceUnavailableException('Apple private key is invalid');}
    return new SignJWT({}).setProtectedHeader({alg:'ES256',kid:this.require('APPLE_KEY_ID')}).setIssuer(this.require('APPLE_TEAM_ID')).setSubject(this.require('APPLE_CLIENT_ID')).setAudience('https://appleid.apple.com').setIssuedAt().setExpirationTime('180d').sign(key);
  }

  private require(name:string){const value=this.config.get<string>(name);if(!value)throw new ServiceUnavailableException(`${name} is not configured`);return value;}
}
