import { ArrayNotEmpty,IsArray,IsDateString,IsEnum,IsOptional,IsString,IsNotEmpty } from 'class-validator';
import { SportType } from '@prisma/client';
export class AddressDto{@IsString()@IsNotEmpty()title!:string;@IsString()@IsNotEmpty()recipientName!:string;@IsString()@IsNotEmpty()phone!:string;@IsString()@IsNotEmpty()city!:string;@IsString()@IsNotEmpty()district!:string;@IsString()@IsNotEmpty()line1!:string;@IsOptional()@IsString()postalCode?:string;}
export class UpdateProfileDto{
  @IsOptional()@IsString()@IsNotEmpty()firstName?:string;
  @IsOptional()@IsString()@IsNotEmpty()lastName?:string;
  @IsOptional()@IsDateString()birthDate?:string;
  @IsOptional()@IsString()@IsNotEmpty()phone?:string;
  @IsOptional()@IsString()@IsNotEmpty()city?:string;
  @IsOptional()@IsArray()@ArrayNotEmpty()@IsEnum(SportType,{each:true})sports?:SportType[];
}
