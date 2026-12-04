var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query, UseGuards, } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags, } from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';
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
let UsersController = class UsersController {
    usersService;
    constructor(usersService) {
        this.usersService = usersService;
    }
    register(dto) {
        return this.usersService.register(dto);
    }
    findAllAccounts(query) {
        return this.usersService.findAllAccounts(query.role);
    }
    createAccount(dto) {
        return this.usersService.createManagedAccount(dto);
    }
    updateAccount(id, dto) {
        return this.usersService.updateAccount(id, dto);
    }
    removeAccount(id, user) {
        return this.usersService.removeAccount(id, user.id);
    }
    getOwnProfile(user) {
        return this.usersService.findOwnAccount(user.id);
    }
    updateOwnCustomer(user, dto) {
        return this.usersService.updateOwnAccount(user.id, UserRole.CUSTOMER, dto);
    }
    removeOwnCustomer(user) {
        return this.usersService.removeOwnAccount(user.id, UserRole.CUSTOMER);
    }
    updateOwnStaff(user, dto) {
        return this.usersService.updateOwnAccount(user.id, UserRole.STAFF, dto);
    }
    removeOwnStaff(user) {
        return this.usersService.removeOwnAccount(user.id, UserRole.STAFF);
    }
};
__decorate([
    Post('register'),
    Public(),
    ApiOperation({
        summary: 'Register a customer account',
        description: 'Public registration always creates a CUSTOMER account.',
    }),
    ApiCreatedResponse({
        type: UserResponseDto,
        example: {
            id: 12,
            username: 'demo.customer',
            email: 'customer@example.com',
            name: 'Jordan Customer',
            role: UserRole.CUSTOMER,
        },
    }),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateUserDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "register", null);
__decorate([
    Get('accounts'),
    UseGuards(RolesGuard),
    Roles(UserRole.ADMIN),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'List accounts',
        description: 'Admins only. Optionally filter by CUSTOMER, STAFF, or ADMIN. Password hashes are never returned.',
    }),
    ApiOkResponse({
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
    }),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [FindAccountsQueryDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "findAllAccounts", null);
__decorate([
    Post('accounts'),
    UseGuards(RolesGuard),
    Roles(UserRole.ADMIN),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Create a customer, staff, or admin account',
        description: 'Admins only. Public registration remains restricted to CUSTOMER accounts.',
    }),
    ApiCreatedResponse({
        type: UserResponseDto,
        example: {
            id: 21,
            username: 'new-admin',
            email: 'admin@example.com',
            name: 'New Admin',
            role: UserRole.ADMIN,
        },
    }),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateManagedAccountDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "createAccount", null);
__decorate([
    Patch('accounts/:id'),
    UseGuards(RolesGuard),
    Roles(UserRole.ADMIN),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Update an account',
        description: 'Admins only. Update account details, password, or role.',
    }),
    ApiParam({ name: 'id', type: Number, example: 12 }),
    ApiOkResponse({ type: UserResponseDto }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdateAccountDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updateAccount", null);
__decorate([
    Delete('accounts/:id'),
    HttpCode(HttpStatus.NO_CONTENT),
    UseGuards(RolesGuard),
    Roles(UserRole.ADMIN),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Delete an account',
        description: 'Admins only. You cannot delete your own account or the last admin account.',
    }),
    ApiParam({ name: 'id', type: Number, example: 12 }),
    ApiNoContentResponse({ description: 'Account deleted.' }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "removeAccount", null);
__decorate([
    Get('me'),
    UseGuards(RolesGuard),
    Roles(UserRole.CUSTOMER, UserRole.STAFF, UserRole.ADMIN),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Get your profile',
        description: 'Customers, staff, and admins can view only their own profile.',
    }),
    ApiOkResponse({ type: UserResponseDto }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "getOwnProfile", null);
__decorate([
    Patch('customers/me'),
    UseGuards(RolesGuard),
    Roles(UserRole.CUSTOMER),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Update your customer account',
        description: 'Customers can update their own account details or password. Role changes are not allowed.',
    }),
    ApiOkResponse({ type: UserResponseDto }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdateSelfAccountDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updateOwnCustomer", null);
__decorate([
    Delete('customers/me'),
    HttpCode(HttpStatus.NO_CONTENT),
    UseGuards(RolesGuard),
    Roles(UserRole.CUSTOMER),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Delete your customer account',
        description: 'Customers can delete only their own account. Booking history may prevent deletion.',
    }),
    ApiNoContentResponse({ description: 'Your account was deleted.' }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "removeOwnCustomer", null);
__decorate([
    Patch('staff/me'),
    UseGuards(RolesGuard),
    Roles(UserRole.STAFF),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Update your staff account',
        description: 'Staff can update their own account details or password. Role changes are not allowed.',
    }),
    ApiOkResponse({ type: UserResponseDto }),
    __param(0, CurrentUser()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdateSelfAccountDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updateOwnStaff", null);
__decorate([
    Delete('staff/me'),
    HttpCode(HttpStatus.NO_CONTENT),
    UseGuards(RolesGuard),
    Roles(UserRole.STAFF),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Delete your staff account',
        description: 'Staff can delete only their own account.',
    }),
    ApiNoContentResponse({ description: 'Your account was deleted.' }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "removeOwnStaff", null);
UsersController = __decorate([
    ApiTags('Users'),
    Controller('users'),
    __metadata("design:paramtypes", [UsersService])
], UsersController);
export { UsersController };
//# sourceMappingURL=users.controller.js.map