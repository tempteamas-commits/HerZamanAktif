import { Body,Controller,Delete,Get,Param,Patch,Post,UseGuards } from '@nestjs/common';import { ApiTags } from '@nestjs/swagger';import { CurrentUser,AuthenticatedUser } from '../auth/current-user.decorator';import { JwtAuthGuard } from '../auth/jwt-auth.guard';import { OnboardingGuard } from '../auth/onboarding.guard';import { AddressDto,UpdateProfileDto } from './users.dto';import { UsersService } from './users.service';
@ApiTags('me')@UseGuards(JwtAuthGuard)@Controller('me')export class UsersController{
  constructor(private readonly users:UsersService){}
  @Get('profile')profile(@CurrentUser()u:AuthenticatedUser){return this.users.profile(u.id);}
  @Patch('profile')updateProfile(@CurrentUser()u:AuthenticatedUser,@Body()d:UpdateProfileDto){return this.users.updateProfile(u.id,{...d,birthDate:d.birthDate?new Date(d.birthDate):undefined});}
  @Get('dashboard')@UseGuards(OnboardingGuard)dashboard(@CurrentUser()u:AuthenticatedUser){return this.users.dashboard(u.id);}
  @Get('addresses')addresses(@CurrentUser()u:AuthenticatedUser){return this.users.addresses(u.id);}
  @Post('addresses')create(@CurrentUser()u:AuthenticatedUser,@Body()d:AddressDto){return this.users.createAddress(u.id,d);}
  @Patch('addresses/:id')update(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string,@Body()d:AddressDto){return this.users.updateAddress(u.id,id,d);}
  @Delete('addresses/:id')delete(@CurrentUser()u:AuthenticatedUser,@Param('id')id:string){return this.users.deleteAddress(u.id,id);}
}
