import { ArrayNotEmpty, IsArray, IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { AuthProvider, SportType } from '@prisma/client';
export class RegisterDto{
  @IsEnum(AuthProvider) provider!:AuthProvider;
  /** Provider ID token (Google button), or identityTicket from POST /auth/apple/exchange. Exactly one. */
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(8192) idToken?:string;
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(4096) identityTicket?:string;
  @IsString() @IsNotEmpty() firstName!:string;
  @IsString() @IsNotEmpty() lastName!:string;
  @IsDateString() birthDate!:string;
  @IsString() @IsNotEmpty() phone!:string;
  @IsString() @IsNotEmpty() city!:string;
  @IsArray() @ArrayNotEmpty() @IsEnum(SportType,{each:true}) sports!:SportType[];
}
export class LoginDto{@IsEnum(AuthProvider)provider!:AuthProvider;@IsOptional()@IsString()@IsNotEmpty()@MaxLength(8192)idToken?:string;@IsOptional()@IsString()@IsNotEmpty()@MaxLength(4096)identityTicket?:string;}
export class RefreshDto{@IsString()@IsNotEmpty()refreshToken!:string;}
