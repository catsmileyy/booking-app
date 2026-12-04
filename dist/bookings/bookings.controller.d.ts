import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';
import { UpdateCancellationFeeDto } from './dto/update-cancellation-fee.dto.js';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { BookingResponseDto } from './dto/booking-response.dto.js';
import { BookingStatusCountDto } from './dto/booking-status-count.dto.js';
import { MonthlyBookingCountDto } from './dto/monthly-booking-count.dto.js';
import { MonthlyBookingCountQueryDto } from './dto/monthly-booking-count-query.dto.js';
export declare class BookingsController {
    private readonly bookingsService;
    constructor(bookingsService: BookingsService);
    findAll(user: AuthenticatedUser): Promise<BookingResponseDto[]>;
    getStatusCounts(user: AuthenticatedUser): Promise<BookingStatusCountDto[]>;
    getMonthlyBookingCounts(query: MonthlyBookingCountQueryDto, user: AuthenticatedUser): Promise<MonthlyBookingCountDto[]>;
    findOne(id: number, user: AuthenticatedUser): Promise<BookingResponseDto>;
    create(createBookingDto: CreateBookingDto, user: AuthenticatedUser): Promise<BookingResponseDto>;
    replace(id: number, body: CreateBookingDto, user: AuthenticatedUser): Promise<BookingResponseDto>;
    update(id: number, body: UpdateBookingDto, user: AuthenticatedUser): Promise<BookingResponseDto>;
    updateStatus(id: number, body: UpdateBookingStatusDto, user: AuthenticatedUser): Promise<BookingResponseDto>;
    cancel(id: number, user: AuthenticatedUser): Promise<BookingResponseDto>;
    updateCancellationFee(id: number, body: UpdateCancellationFeeDto, user: AuthenticatedUser): Promise<BookingResponseDto>;
}
