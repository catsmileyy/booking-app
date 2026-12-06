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
import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put, Query, UseGuards, } from '@nestjs/common';
import { UserRole } from '../users/enums/user-role.enum.js';
import { Roles } from '../authorization/roles.decorator.js';
import { RolesGuard } from '../authorization/roles.guard.js';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';
import { UpdateCancellationFeeDto } from './dto/update-cancellation-fee.dto.js';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto.js';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags, } from '@nestjs/swagger';
import { BookingResponseDto } from './dto/booking-response.dto.js';
import { BookingStatusCountDto } from './dto/booking-status-count.dto.js';
import { MonthlyBookingCountDto } from './dto/monthly-booking-count.dto.js';
import { MonthlyBookingCountQueryDto } from './dto/monthly-booking-count-query.dto.js';
const bookingExample = {
    id: 42,
    customer: { id: 7, username: 'demo.customer', name: 'Jordan Customer' },
    room: {
        id: 1,
        name: 'Cedar Meeting Room',
        capacity: 8,
        hourlyRate: '45.00',
        amenities: ['Whiteboard', 'Projector'],
    },
    startAt: '2030-06-15T02:00:00.000Z',
    endAt: '2030-06-15T04:00:00.000Z',
    guestCount: 4,
    status: 'PENDING',
    subtotal: '90.00',
    cancellationFee: '9.00',
    cancellationReason: null,
    createdAt: '2030-06-01T10:00:00.000Z',
    updatedAt: '2030-06-01T10:00:00.000Z',
};
let BookingsController = class BookingsController {
    bookingsService;
    constructor(bookingsService) {
        this.bookingsService = bookingsService;
    }
    findAll(user) {
        return this.bookingsService.findAll(user);
    }
    getStatusCounts(user) {
        return this.bookingsService.getStatusCounts(user);
    }
    getMonthlyBookingCounts(query, user) {
        return this.bookingsService.getMonthlyBookingCounts(query, user);
    }
    findOne(id, user) {
        return this.bookingsService.findOne(id, user);
    }
    create(createBookingDto, user) {
        return this.bookingsService.create(createBookingDto, user);
    }
    replace(id, body, user) {
        return this.bookingsService.replace(id, body, user);
    }
    update(id, body, user) {
        return this.bookingsService.update(id, body, user);
    }
    updateStatus(id, body, user) {
        return this.bookingsService.updateStatus(id, body.status, user);
    }
    cancel(id, user) {
        return this.bookingsService.cancel(id, user);
    }
    updateCancellationFee(id, body, user) {
        return this.bookingsService.updateCancellationFee(id, body.cancellationFee, user);
    }
};
__decorate([
    Get(),
    ApiOperation({
        summary: 'List bookings',
        description: 'Customers receive their own bookings; staff and admins receive all bookings.',
    }),
    ApiOkResponse({
        type: BookingResponseDto,
        isArray: true,
        example: [bookingExample],
    }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "findAll", null);
__decorate([
    Get('reports/status-counts'),
    UseGuards(RolesGuard),
    Roles(UserRole.STAFF, UserRole.ADMIN),
    ApiOperation({
        summary: 'Get booking counts grouped by status',
        description: 'Staff and admins receive counts for every booking status. Statuses with no bookings have a count of zero.',
    }),
    ApiOkResponse({
        type: BookingStatusCountDto,
        isArray: true,
        example: [
            { status: 'PENDING', count: 4 },
            { status: 'CONFIRMED', count: 12 },
            { status: 'REJECTED', count: 2 },
            { status: 'CANCELLED', count: 1 },
            { status: 'COMPLETED', count: 8 },
        ],
    }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "getStatusCounts", null);
__decorate([
    Get('reports/monthly-counts'),
    UseGuards(RolesGuard),
    Roles(UserRole.STAFF, UserRole.ADMIN),
    ApiOperation({
        summary: 'Get monthly booking counts for a date range',
        description: 'Counts all bookings and reports revenue by their start month in Asia/Bangkok time. Revenue includes subtotals for confirmed/completed bookings and cancellation fees for cancelled bookings; pending/rejected bookings are excluded. This is derived from booking values, not verified payment transactions. The inclusive date range uses YYYY-MM-DD calendar dates. Every month in the range is returned, with zeros when there are no bookings or revenue.',
    }),
    ApiOkResponse({
        type: MonthlyBookingCountDto,
        isArray: true,
        example: [
            { month: '2030-01', count: 18, revenue: '1250.00' },
            { month: '2030-02', count: 0, revenue: '0.00' },
            { month: '2030-03', count: 22, revenue: '980.00' },
        ],
    }),
    __param(0, Query()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [MonthlyBookingCountQueryDto, Object]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "getMonthlyBookingCounts", null);
__decorate([
    Get(':id'),
    ApiOperation({
        summary: 'Get booking details',
        description: 'Customers can view their own bookings; staff and admins can view any booking.',
    }),
    ApiParam({ name: 'id', type: Number, example: 42 }),
    ApiOkResponse({ type: BookingResponseDto, example: bookingExample }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "findOne", null);
__decorate([
    Post(),
    UseGuards(RolesGuard),
    Roles(UserRole.CUSTOMER),
    ApiOperation({
        summary: 'Create a booking',
        description: 'Customers only. The server calculates the end time, subtotal, and cancellation fee.',
    }),
    ApiCreatedResponse({ type: BookingResponseDto, example: bookingExample }),
    __param(0, Body()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateBookingDto, Object]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "create", null);
__decorate([
    Put(':id'),
    ApiOperation({
        summary: 'Replace a booking',
        description: 'Customers may update their own booking; staff and admins may update any booking.',
    }),
    ApiParam({ name: 'id', type: Number, example: 42 }),
    ApiOkResponse({ type: BookingResponseDto, example: bookingExample }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, CreateBookingDto, Object]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "replace", null);
__decorate([
    Patch(':id'),
    ApiOperation({
        summary: 'Update booking fields',
        description: 'Customers may update their own booking fields. Staff and admins may update any booking and manually adjust its subtotal or cancellation fee.',
    }),
    ApiParam({ name: 'id', type: Number, example: 42 }),
    ApiOkResponse({ type: BookingResponseDto, example: bookingExample }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdateBookingDto, Object]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "update", null);
__decorate([
    Patch(':id/status'),
    UseGuards(RolesGuard),
    Roles(UserRole.STAFF, UserRole.ADMIN),
    ApiOperation({
        summary: 'Confirm or reject a pending booking',
        description: 'Staff and admins can transition PENDING to CONFIRMED or REJECTED.',
    }),
    ApiParam({ name: 'id', type: Number, example: 42 }),
    ApiOkResponse({
        type: BookingResponseDto,
        example: { ...bookingExample, status: 'CONFIRMED' },
    }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdateBookingStatusDto, Object]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "updateStatus", null);
__decorate([
    Patch(':id/cancel'),
    UseGuards(RolesGuard),
    Roles(UserRole.CUSTOMER, UserRole.STAFF, UserRole.ADMIN),
    ApiOperation({
        summary: 'Cancel a pending or confirmed booking',
        description: 'Customers can cancel their own bookings; staff/admin can cancel any.',
    }),
    ApiParam({ name: 'id', type: Number, example: 42 }),
    ApiOkResponse({
        type: BookingResponseDto,
        example: { ...bookingExample, status: 'CANCELLED' },
    }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "cancel", null);
__decorate([
    Patch(':id/cancellation-fee'),
    UseGuards(RolesGuard),
    Roles(UserRole.STAFF, UserRole.ADMIN),
    ApiOperation({
        summary: 'Adjust a booking cancellation fee',
        description: 'Staff and admins may change the fee, including waiving it to zero.',
    }),
    ApiParam({ name: 'id', type: Number, example: 42 }),
    ApiOkResponse({
        type: BookingResponseDto,
        example: { ...bookingExample, cancellationFee: '0.00' },
    }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdateCancellationFeeDto, Object]),
    __metadata("design:returntype", void 0)
], BookingsController.prototype, "updateCancellationFee", null);
BookingsController = __decorate([
    ApiTags('Bookings'),
    ApiBearerAuth('access-token'),
    Controller('bookings'),
    __metadata("design:paramtypes", [BookingsService])
], BookingsController);
export { BookingsController };
//# sourceMappingURL=bookings.controller.js.map