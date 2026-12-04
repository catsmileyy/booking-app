import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { UserRole } from './enums/user-role.enum.js';
import { Roles } from '../authorization/roles.decorator.js';
import { RolesGuard } from '../authorization/roles.guard.js';
import { CreateUserDto } from './dto/user.dto.js';
import { CreateManagedAccountDto } from './dto/create-managed-account.dto.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';
import { UpdateSelfAccountDto } from './dto/update-self-account.dto.js';
import { FindAccountsQueryDto } from './dto/find-accounts-query.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  @Public()
  @ApiOperation({
    summary: 'Register a customer account',
    description: 'Public registration always creates a CUSTOMER account.',
  })
  @ApiCreatedResponse({
    type: UserResponseDto,
    example: {
      id: 12,
      username: 'demo.customer',
      email: 'customer@example.com',
      name: 'Jordan Customer',
      role: UserRole.CUSTOMER,
    },
  })
  register(@Body() dto: CreateUserDto) {
    return this.usersService.register(dto);
  }

  @Get('accounts')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'List accounts',
    description:
      'Admins only. Optionally filter by CUSTOMER, STAFF, or ADMIN. Password hashes are never returned.',
  })
  @ApiOkResponse({
    type: UserResponseDto,
    isArray: true,
    example: [
      {
        id: 12,
        username: 'demo.customer',
        email: 'customer@example.com',
        name: 'Jordan Customer',
        role: UserRole.CUSTOMER,
      },
    ],
  })
  findAllAccounts(@Query() query: FindAccountsQueryDto) {
    return this.usersService.findAllAccounts(query.role);
  }

  @Post('accounts')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Create a customer, staff, or admin account',
    description:
      'Admins only. Public registration remains restricted to CUSTOMER accounts.',
  })
  @ApiCreatedResponse({
    type: UserResponseDto,
    example: {
      id: 21,
      username: 'new-admin',
      email: 'admin@example.com',
      name: 'New Admin',
      role: UserRole.ADMIN,
    },
  })
  createAccount(@Body() dto: CreateManagedAccountDto) {
    return this.usersService.createManagedAccount(dto);
  }

  @Patch('accounts/:id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Update an account',
    description:
      'Admins only. Update account details, password, or role.',
  })
  @ApiParam({ name: 'id', type: Number, example: 12 })
  @ApiOkResponse({ type: UserResponseDto })
  updateAccount(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() dto: UpdateAccountDto,
  ) {
    return this.usersService.updateAccount(id, dto);
  }

  @Delete('accounts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Delete an account',
    description:
      'Admins only. You cannot delete your own account or the last admin account.',
  })
  @ApiParam({ name: 'id', type: Number, example: 12 })
  @ApiNoContentResponse({ description: 'Account deleted.' })
  removeAccount(
    @Param('id', new ParseIntPipe()) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.usersService.removeAccount(id, user.id);
  }

  @Get('me')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CUSTOMER, UserRole.STAFF, UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Get your profile',
    description:
      'Customers, staff, and admins can view only their own profile.',
  })
  @ApiOkResponse({ type: UserResponseDto })
  getOwnProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.findOwnAccount(user.id);
  }

  @Patch('customers/me')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Update your customer account',
    description:
      'Customers can update their own account details or password. Role changes are not allowed.',
  })
  @ApiOkResponse({ type: UserResponseDto })
  updateOwnCustomer(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateSelfAccountDto,
  ) {
    return this.usersService.updateOwnAccount(
      user.id,
      UserRole.CUSTOMER,
      dto,
    );
  }

  @Delete('customers/me')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Delete your customer account',
    description:
      'Customers can delete only their own account. Booking history may prevent deletion.',
  })
  @ApiNoContentResponse({ description: 'Your account was deleted.' })
  removeOwnCustomer(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.removeOwnAccount(user.id, UserRole.CUSTOMER);
  }

  @Patch('staff/me')
  @UseGuards(RolesGuard)
  @Roles(UserRole.STAFF)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Update your staff account',
    description:
      'Staff can update their own account details or password. Role changes are not allowed.',
  })
  @ApiOkResponse({ type: UserResponseDto })
  updateOwnStaff(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateSelfAccountDto,
  ) {
    return this.usersService.updateOwnAccount(user.id, UserRole.STAFF, dto);
  }

  @Delete('staff/me')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles(UserRole.STAFF)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Delete your staff account',
    description: 'Staff can delete only their own account.',
  })
  @ApiNoContentResponse({ description: 'Your account was deleted.' })
  removeOwnStaff(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.removeOwnAccount(user.id, UserRole.STAFF);
  }
}
