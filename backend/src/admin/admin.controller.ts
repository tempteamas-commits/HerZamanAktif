import { Body, Controller, Param, Patch, Post, Get, UseGuards, Delete,UploadedFile,UseInterceptors,ParseFilePipeBuilder } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { QueueAdminService } from './queue-admin.service';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';import { CurrentUser,AuthenticatedUser } from '../auth/current-user.decorator';import { Roles } from '../rbac/roles';import { RolesGuard } from '../rbac/roles.guard';import { AdminService } from './admin.service';import { AdminRolesDto,OrderUpdateDto,RewardDto,UpdateRewardDto,UserStatusDto } from './admin.dto';
@ApiTags('admin')@UseGuards(JwtAuthGuard,RolesGuard)@Controller('admin')
export class AdminController{
  constructor(private readonly admin:AdminService,private readonly queues:QueueAdminService){}
  @Post('rewards')@Roles('PRODUCT_MANAGER')createReward(@CurrentUser()u:AuthenticatedUser,@Body()d:RewardDto){return this.admin.createReward(u.id,d);}
  @Get('rewards')@Roles('PRODUCT_MANAGER')rewards(){return this.admin.rewards();}
  @Patch('rewards/:id')@Roles('PRODUCT_MANAGER')updateReward(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Body()d:UpdateRewardDto){return this.admin.updateReward(u.id,id,d);}
  @Delete('rewards/:id')@Roles('PRODUCT_MANAGER')removeReward(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string){return this.admin.removeReward(u.id,id);}
  @Post('rewards/:id/image')@Roles('PRODUCT_MANAGER')@UseInterceptors(FileInterceptor('file',{limits:{fileSize:5*1024*1024}}))uploadImage(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@UploadedFile(new ParseFilePipeBuilder().addFileTypeValidator({fileType:/(jpeg|png|webp)$/}).addMaxSizeValidator({maxSize:5*1024*1024}).build())file:Express.Multer.File){return this.admin.uploadRewardImage(u.id,id,file);}
  @Delete('rewards/:id/image')@Roles('PRODUCT_MANAGER')deleteImage(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string){return this.admin.deleteRewardImage(u.id,id);}
  @Get('orders')@Roles('ORDER_MANAGER')orders(){return this.admin.orders();}
  @Patch('orders/:id')@Roles('ORDER_MANAGER')updateOrder(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Body()d:OrderUpdateDto){return this.admin.updateOrder(u.id,id,d);}
  @Patch('users/:id/status')@Roles('USER_MANAGER')updateUser(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Body()d:UserStatusDto){return this.admin.updateUserStatus(u.id,id,d.status);}
  @Get('users')@Roles('USER_MANAGER')users(){return this.admin.users();}
  @Get('users/:id')@Roles('USER_MANAGER')user(@Param('id')id:string){return this.admin.user(id);}
  @Patch('users/:id/admin-roles')@Roles('SUPER_ADMIN')setRoles(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Body()d:AdminRolesDto){return this.admin.setAdminRoles(u.id,id,d.roles);}
  @Get('analytics')@Roles('ANALYST')analytics(){return this.admin.analytics();}
  @Get('queues')@Roles('ANALYST')queueStatus(){return this.queues.status();}
  @Get('queues/:queue/failed')@Roles('SUPER_ADMIN')failedJobs(@Param('queue')queue:string){return this.queues.failed(queue);}
  @Post('queues/:queue/:jobId/retry')@Roles('SUPER_ADMIN')retryJob(@Param('queue')queue:string,@Param('jobId')jobId:string){return this.queues.retry(queue,jobId);}
}
