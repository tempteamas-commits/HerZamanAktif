import { ArrayNotEmpty, IsArray, IsDateString, IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { AuthProvider, SportType } from '@prisma/client';
export class RegisterDto{
  @IsEnum(AuthProvider) provider!:AuthProvider;
  @IsString() @IsNotEmpty() idToken!:string;
  @IsString() @IsNotEmpty() firstName!:string;
  @IsString() @IsNotEmpty() lastName!:string;
  @IsDateString() birthDate!:string;
  @IsString() @IsNotEmpty() phone!:string;
  @IsString() @IsNotEmpty() city!:string;
  @IsArray() @ArrayNotEmpty() @IsEnum(SportType,{each:true}) sports!:SportType[];
}
export class LoginDto{@IsEnum(AuthProvider)provider!:AuthProvider;@IsString()@IsNotEmpty()idToken!:string;}
export class RefreshDto{@IsString()@IsNotEmpty()refreshToken!:string;}
