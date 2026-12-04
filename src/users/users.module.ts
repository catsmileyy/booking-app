import { Module } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { User } from '../database/entities/user.entity.js';
import { AuthorizationModule } from '../authorization/authorization.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([User]), AuthorizationModule],
  providers: [UsersService, PasswordHasher],
  exports: [UsersService],
  controllers: [UsersController],
})
export class UsersModule {}