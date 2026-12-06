import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '../users/enums/user-role.enum.js';
import { Roles } from '../authorization/roles.decorator.js';
import { RolesGuard } from '../authorization/roles.guard.js';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';
import { UpdateCancellationFeeDto } from './dto/update-cancellation-fee.dto.js';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto.js';
import { CurrentUser } from '@nestjs/authentication';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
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

@ApiTags('Bookings')
@ApiBearerAuth('access-token')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  @ApiOperation({
    summary: 'List bookings',
    description:
      'Customers receive their own bookings; staff and admins receive all bookings.',
  })
  @ApiOkResponse({
    type: BookingResponseDto,
    isArray: true,
    example: [bookingExample],
  })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.bookingsService.findAll(user);
  }

  @Get('reports/status-counts')
  @UseGuards(RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get booking counts grouped by status',
    description:
      'Staff and admins receive counts for every booking status. Statuses with no bookings have a count of zero.',
  })
  @ApiOkResponse({
    type: BookingStatusCountDto,
    isArray: true,
    example: [
      { status: 'PENDING', count: 4 },
      { status: 'CONFIRMED', count: 12 },
      { status: 'REJECTED', count: 2 },
      { status: 'CANCELLED', count: 1 },
      { status: 'COMPLETED', count: 8 },
    ],
  })
  getStatusCounts(@CurrentUser() user: AuthenticatedUser) {
    return this.bookingsService.getStatusCounts(user);
  }

  @Get('reports/monthly-counts')
  @UseGuards(RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get monthly booking counts for a date range',
    description:
      'Counts all bookings and reports revenue by their start month in Asia/Bangkok time. Revenue includes subtotals for confirmed/completed bookings and cancellation fees for cancelled bookings; pending/rejected bookings are excluded. This is derived from booking values, not verified payment transactions. The inclusive date range uses YYYY-MM-DD calendar dates. Every month in the range is returned, with zeros when there are no bookings or revenue.',
  })
  @ApiOkResponse({
    type: MonthlyBookingCountDto,
    isArray: true,
    example: [
      { month: '2030-01', count: 18, revenue: '1250.00' },
      { month: '2030-02', count: 0, revenue: '0.00' },
      { month: '2030-03', count: 22, revenue: '980.00' },
    ],
  })
  getMonthlyBookingCounts(
    @Query() query: MonthlyBookingCountQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bookingsService.getMonthlyBookingCounts(query, user);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get booking details',
    description:
      'Customers can view their own bookings; staff and admins can view any booking.',
  })
  @ApiParam({ name: 'id', type: Number, example: 42 })
  @ApiOkResponse({ type: BookingResponseDto, example: bookingExample })
  findOne(
    @Param('id', new ParseIntPipe()) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bookingsService.findOne(id, user);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({
    summary: 'Create a booking',
    description:
      'Customers only. The server calculates the end time, subtotal, and cancellation fee.',
  })
  @ApiCreatedResponse({ type: BookingResponseDto, example: bookingExample })
  create(
    @Body() createBookingDto: CreateBookingDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bookingsService.create(createBookingDto, user);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Replace a booking',
    description:
      'Customers may update their own booking; staff and admins may update any booking.',
  })
  @ApiParam({ name: 'id', type: Number, example: 42 })
  @ApiOkResponse({ type: BookingResponseDto, example: bookingExample })
  replace(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() body: CreateBookingDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bookingsService.replace(id, body, user);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update booking fields',
    description:
      'Customers may update their own booking fields. Staff and admins may update any booking and manually adjust its subtotal or cancellation fee.',
  })
  @ApiParam({ name: 'id', type: Number, example: 42 })
  @ApiOkResponse({ type: BookingResponseDto, example: bookingExample })
  update(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() body: UpdateBookingDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bookingsService.update(id, body, user);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Confirm or reject a pending booking',
    description:
      'Staff and admins can transition PENDING to CONFIRMED or REJECTED.',
  })
  @ApiParam({ name: 'id', type: Number, example: 42 })
  @ApiOkResponse({
    type: BookingResponseDto,
    example: { ...bookingExample, status: 'CONFIRMED' },
  })
  updateStatus(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() body: UpdateBookingStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bookingsService.updateStatus(id, body.status, user);
  }

  @Patch(':id/cancel')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CUSTOMER, UserRole.STAFF, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Cancel a pending or confirmed booking',
    description:
      'Customers can cancel their own bookings; staff/admin can cancel any.',
  })
  @ApiParam({ name: 'id', type: Number, example: 42 })
  @ApiOkResponse({
    type: BookingResponseDto,
    example: { ...bookingExample, status: 'CANCELLED' },
  })
  cancel(
    @Param('id', new ParseIntPipe()) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bookingsService.cancel(id, user);
  }

  @Patch(':id/cancellation-fee')
  @UseGuards(RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Adjust a booking cancellation fee',
    description:
      'Staff and admins may change the fee, including waiving it to zero.',
  })
  @ApiParam({ name: 'id', type: Number, example: 42 })
  @ApiOkResponse({
    type: BookingResponseDto,
    example: { ...bookingExample, cancellationFee: '0.00' },
  })
  updateCancellationFee(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() body: UpdateCancellationFeeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.bookingsService.updateCancellationFee(
      id,
      body.cancellationFee,
      user,
    );
  }
}
