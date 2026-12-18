import { IsEnum, IsInt, IsOptional, IsPositive, IsString, IsUrl } from 'class-validator';
import { PartialType } from '@nestjs/swagger';
import { AdminRole, OrderStatus, SportType, UserStatus } from '@prisma/client';
export class RewardDto{@IsString()name!:string;@IsString()description!:string;@IsEnum(SportType)sport!:SportType;@IsInt()@IsPositive()pointsCost!:number;@IsOptional()@IsUrl()imageUrl?:string;}
export class UpdateRewardDto extends PartialType(RewardDto){}
export class OrderUpdateDto{@IsEnum(OrderStatus)status!:OrderStatus;@IsOptional()@IsString()cargoCompany?:string;@IsOptional()@IsString()trackingNumber?:string;}
export class UserStatusDto{@IsEnum(UserStatus)status!:UserStatus;}
export class AdminRolesDto{@IsEnum(AdminRole,{each:true})roles!:AdminRole[];}
