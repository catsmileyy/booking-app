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
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, } from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, LessThanOrEqual, Repository, } from 'typeorm';
import { Booking, BookingStatus } from '../database/entities/booking.entity.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { BookingPolicy } from '../authorization/policies/booking.policy.js';
import { RoomsService } from '../rooms/rooms.service.js';
const reportingTimeZone = 'Asia/Bangkok';
const bangkokDateTimeFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: reportingTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
});
let BookingsService = class BookingsService {
    bookingsRepository;
    dataSource;
    roomsService;
    authorization;
    constructor(bookingsRepository, dataSource, roomsService, authorization) {
        this.bookingsRepository = bookingsRepository;
        this.dataSource = dataSource;
        this.roomsService = roomsService;
        this.authorization = authorization;
    }
    async findAll(user) {
        const query = this.createVisibleBookingsQuery(user).orderBy('booking.startAt', 'ASC');
        const bookings = await query.getMany();
        return bookings.map(toBookingResponseDto);
    }
    async findOne(id, user) {
        const booking = await this.findVisibleBooking(id, user, this.bookingsRepository);
        return toBookingResponseDto(booking);
    }
    async getStatusCounts(user) {
        if (user.role !== UserRole.STAFF && user.role !== UserRole.ADMIN) {
            throw new ForbiddenException('Only staff or admins can view booking reports');
        }
        const rows = await this.bookingsRepository
            .createQueryBuilder('booking')
            .select('booking.status', 'status')
            .addSelect('COUNT(booking.id)', 'count')
            .groupBy('booking.status')
            .getRawMany();
        const countsByStatus = new Map(rows.map(({ status, count }) => [status, Number(count)]));
        return Object.values(BookingStatus).map((status) => ({
            status,
            count: countsByStatus.get(status) ?? 0,
        }));
    }
    async getMonthlyBookingCounts(query, user) {
        if (user.role !== UserRole.STAFF && user.role !== UserRole.ADMIN) {
            throw new ForbiddenException('Only staff or admins can view booking reports');
        }
        const rows = await this.bookingsRepository
            .createQueryBuilder('booking')
            .select(`TO_CHAR(DATE_TRUNC('month', booking.startAt AT TIME ZONE '${reportingTimeZone}'), 'YYYY-MM')`, 'month')
            .addSelect('COUNT(booking.id)', 'count')
            .addSelect(`ROUND(COALESCE(SUM(
          CASE
            WHEN booking.status IN ('${BookingStatus.CONFIRMED}', '${BookingStatus.COMPLETED}') THEN booking.subtotal
            WHEN booking.status = '${BookingStatus.CANCELLED}' THEN booking.cancellation_fee
            ELSE 0
          END
        ), 0), 2)::text`, 'revenue')
            .where(`(CAST(:startDate AS date) AT TIME ZONE '${reportingTimeZone}') <= booking.startAt`, { startDate: query.startDate })
            .andWhere(`booking.startAt < ((CAST(:endDate AS date) + INTERVAL '1 day') AT TIME ZONE '${reportingTimeZone}')`, { endDate: query.endDate })
            .groupBy(`DATE_TRUNC('month', booking.startAt AT TIME ZONE '${reportingTimeZone}')`)
            .orderBy('month', 'ASC')
            .getRawMany();
        const valuesByMonth = new Map(rows.map(({ month, count, revenue }) => [
            month,
            { count: Number(count), revenue },
        ]));
        return getMonthsInRange(query.startDate, query.endDate).map((month) => ({
            month,
            count: valuesByMonth.get(month)?.count ?? 0,
            revenue: valuesByMonth.get(month)?.revenue ?? '0.00',
        }));
    }
    async completeFinishedBookings() {
        await this.bookingsRepository.update({
            status: BookingStatus.CONFIRMED,
            endAt: LessThanOrEqual(new Date()),
        }, { status: BookingStatus.COMPLETED });
    }
    async cancelUnconfirmedBookings() {
        await this.bookingsRepository.update({
            status: BookingStatus.PENDING,
            startAt: LessThanOrEqual(new Date()),
        }, {
            status: BookingStatus.CANCELLED,
            cancellationFee: '0.00',
            cancellationReason: 'Automatically cancelled because it was not confirmed before the booking start time.',
        });
    }
    async create(data, user) {
        if (user.role !== UserRole.CUSTOMER) {
            throw new ForbiddenException('Only customers can create bookings');
        }
        validateDuration(data.durationHours);
        const startAt = parseStartAt(data.startAt);
        ensureFutureStart(startAt);
        const endAt = addHours(startAt, data.durationHours);
        validateOperatingHours(startAt, endAt);
        const room = await this.getBookableRoom(data.roomId, data.guestCount);
        const booking = this.bookingsRepository.create({
            customer: { id: user.id },
            room,
            startAt,
            endAt,
            guestCount: data.guestCount,
            status: BookingStatus.PENDING,
            cancellationReason: null,
        });
        return this.saveBooking(booking, user);
    }
    async replace(id, data, user) {
        return this.update(id, data, user);
    }
    async update(id, data, user) {
        if (Object.keys(data).length === 0) {
            throw new BadRequestException('At least one field is required');
        }
        if ((data.subtotal !== undefined || data.cancellationFee !== undefined) &&
            user.role !== UserRole.STAFF &&
            user.role !== UserRole.ADMIN) {
            throw new ForbiddenException('Only staff or admins can adjust booking amounts');
        }
        return this.mutateBooking(id, user, async (booking, manager) => {
            const room = data.roomId === undefined
                ? booking.room
                : await this.getBookableRoom(data.roomId, data.guestCount ?? booking.guestCount);
            const startAt = data.startAt === undefined
                ? booking.startAt
                : parseStartAt(data.startAt);
            const durationHours = data.durationHours ?? getDurationHours(booking.startAt, booking.endAt);
            const guestCount = data.guestCount ?? booking.guestCount;
            validateDuration(durationHours);
            validateGuestCount(guestCount, room.capacity);
            const endAt = addHours(startAt, durationHours);
            if (data.startAt !== undefined || data.durationHours !== undefined) {
                ensureFutureStart(startAt);
            }
            if (data.roomId !== undefined ||
                data.startAt !== undefined ||
                data.durationHours !== undefined) {
                validateOperatingHours(startAt, endAt);
            }
            booking.room = room;
            booking.startAt = startAt;
            booking.endAt = endAt;
            booking.guestCount = guestCount;
            const savedBooking = await this.saveWithOverlapCheck(manager, booking);
            const amountChanges = {};
            if (data.subtotal !== undefined) {
                amountChanges.subtotal = formatMoney(data.subtotal, 'Subtotal');
            }
            if (data.cancellationFee !== undefined) {
                amountChanges.cancellationFee = formatMoney(data.cancellationFee, 'Cancellation fee');
            }
            if (Object.keys(amountChanges).length > 0) {
                await manager.update(Booking, savedBooking.id, amountChanges);
            }
            return savedBooking;
        });
    }
    async updateStatus(id, status, user) {
        if (user.role !== UserRole.STAFF && user.role !== UserRole.ADMIN) {
            throw new ForbiddenException('Only staff or admins can confirm or reject bookings');
        }
        return this.mutateBooking(id, user, async (booking, manager) => {
            if (booking.status !== BookingStatus.PENDING) {
                throw new BadRequestException('Only pending bookings can be confirmed or rejected');
            }
            if (booking.startAt <= new Date()) {
                throw new BadRequestException('Pending bookings can only be confirmed or rejected before their start time');
            }
            booking.status = status;
            return manager.save(booking);
        });
    }
    async cancel(id, user) {
        return this.mutateBooking(id, user, async (booking, manager) => {
            if (booking.status !== BookingStatus.PENDING &&
                booking.status !== BookingStatus.CONFIRMED) {
                throw new BadRequestException('Only pending or confirmed bookings can be cancelled');
            }
            booking.status = BookingStatus.CANCELLED;
            return manager.save(booking);
        });
    }
    async updateCancellationFee(id, cancellationFee, user) {
        if (user.role !== UserRole.STAFF && user.role !== UserRole.ADMIN) {
            throw new ForbiddenException('Only staff or admins can adjust cancellation fees');
        }
        return this.mutateBooking(id, user, async (booking, manager) => {
            booking.cancellationFee = formatMoney(cancellationFee, 'Cancellation fee');
            return manager.save(booking);
        });
    }
    createVisibleBookingsQuery(user, repository = this.bookingsRepository) {
        const query = repository
            .createQueryBuilder('booking')
            .leftJoinAndSelect('booking.customer', 'customer')
            .leftJoinAndSelect('booking.room', 'room');
        if (user.role === UserRole.CUSTOMER) {
            return query.andWhere('customer.id = :userId', { userId: user.id });
        }
        if (user.role === UserRole.STAFF || user.role === UserRole.ADMIN) {
            return query;
        }
        throw new ForbiddenException('You cannot view bookings');
    }
    async findVisibleBooking(id, user, repository, lock = false) {
        const query = this.createVisibleBookingsQuery(user, repository).andWhere('booking.id = :id', { id });
        if (lock) {
            query.setLock('pessimistic_write', undefined, ['booking']);
        }
        const booking = await query.getOne();
        if (!booking) {
            throw new NotFoundException(`Booking with ID ${id} not found`);
        }
        return booking;
    }
    async getBookableRoom(roomId, guestCount) {
        const room = await this.roomsService.findById(roomId);
        validateGuestCount(guestCount, room.capacity);
        return room;
    }
    async saveBooking(booking, user) {
        const savedBooking = await this.dataSource.transaction((manager) => this.saveWithOverlapCheck(manager, booking));
        return this.findOne(savedBooking.id, user);
    }
    async mutateBooking(id, user, update) {
        const savedBooking = await this.dataSource.transaction(async (manager) => {
            const booking = await this.findVisibleBooking(id, user, manager.getRepository(Booking), true);
            await this.authorization.authorize(BookingPolicy, 'update', user, booking);
            return update(booking, manager);
        });
        return this.findOne(savedBooking.id, user);
    }
    async saveWithOverlapCheck(manager, booking) {
        if (booking.status === BookingStatus.PENDING ||
            booking.status === BookingStatus.CONFIRMED) {
            const roomId = booking.room?.id ?? booking.roomId;
            const overlaps = manager
                .createQueryBuilder(Booking, 'existing')
                .select('existing.id')
                .where('existing.room = :roomId', { roomId })
                .andWhere('existing.status IN (:...blockingStatuses)', {
                blockingStatuses: [BookingStatus.PENDING, BookingStatus.CONFIRMED],
            })
                .andWhere('existing.startAt < :requestedEndAt', {
                requestedEndAt: booking.endAt,
            })
                .andWhere('existing.endAt > :requestedStartAt', {
                requestedStartAt: booking.startAt,
            });
            if (booking.id !== undefined) {
                overlaps.andWhere('existing.id <> :bookingId', {
                    bookingId: booking.id,
                });
            }
            if (await overlaps.getOne()) {
                throw new ConflictException('This room is no longer available for the selected time.');
            }
        }
        return manager.save(booking);
    }
};
__decorate([
    Cron(CronExpression.EVERY_MINUTE),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], BookingsService.prototype, "completeFinishedBookings", null);
__decorate([
    Cron(CronExpression.EVERY_MINUTE),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], BookingsService.prototype, "cancelUnconfirmedBookings", null);
BookingsService = __decorate([
    Injectable(),
    __param(0, InjectRepository(Booking)),
    __param(1, InjectDataSource()),
    __metadata("design:paramtypes", [Repository,
        DataSource,
        RoomsService,
        AuthorizationService])
], BookingsService);
export { BookingsService };
function toBookingResponseDto(booking) {
    return {
        id: booking.id,
        customer: {
            id: booking.customer.id,
            username: booking.customer.username,
            name: booking.customer.name,
        },
        room: {
            id: booking.room.id,
            name: booking.room.name,
            capacity: booking.room.capacity,
            hourlyRate: booking.room.hourlyRate,
            amenities: booking.room.amenities,
        },
        startAt: booking.startAt,
        endAt: booking.endAt,
        guestCount: booking.guestCount,
        status: booking.status,
        subtotal: booking.subtotal,
        cancellationFee: booking.cancellationFee,
        cancellationReason: booking.cancellationReason,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
    };
}
function getMonthsInRange(startDate, endDate) {
    let year = Number(startDate.slice(0, 4));
    let month = Number(startDate.slice(5, 7));
    const endYear = Number(endDate.slice(0, 4));
    const endMonth = Number(endDate.slice(5, 7));
    const months = [];
    while (year < endYear || (year === endYear && month <= endMonth)) {
        months.push(`${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`);
        month += 1;
        if (month > 12) {
            year += 1;
            month = 1;
        }
    }
    return months;
}
function parseStartAt(value) {
    const startAt = new Date(value);
    if (Number.isNaN(startAt.getTime())) {
        throw new BadRequestException('Booking start time is invalid');
    }
    return startAt;
}
function ensureFutureStart(startAt) {
    if (startAt.getTime() <= Date.now()) {
        throw new BadRequestException('Booking start time must be in the future');
    }
}
function validateDuration(durationHours) {
    if (!Number.isInteger(durationHours) ||
        durationHours < 1 ||
        durationHours > 8) {
        throw new BadRequestException('Booking duration must be between 1 and 8 hours');
    }
}
function validateOperatingHours(startAt, endAt) {
    const start = getBangkokDateTime(startAt);
    const end = getBangkokDateTime(endAt);
    if (start.date !== end.date ||
        start.minuteOfDay < 8 * 60 ||
        end.minuteOfDay > 22 * 60) {
        throw new BadRequestException('Bookings must start and end between 08:00 and 22:00 Bangkok time on the same day');
    }
}
function getBangkokDateTime(date) {
    const parts = bangkokDateTimeFormatter.formatToParts(date);
    const values = new Map(parts.map(({ type, value }) => [type, value]));
    const year = values.get('year');
    const month = values.get('month');
    const day = values.get('day');
    const hour = values.get('hour');
    const minute = values.get('minute');
    const second = values.get('second');
    if (!year || !month || !day || !hour || !minute || !second) {
        throw new Error('Could not determine Bangkok booking time.');
    }
    return {
        date: `${year}-${month}-${day}`,
        minuteOfDay: Number(hour) * 60 +
            Number(minute) +
            Number(second) / 60 +
            date.getUTCMilliseconds() / 60_000,
    };
}
function validateGuestCount(guestCount, capacity) {
    if (!Number.isInteger(guestCount) || guestCount < 1) {
        throw new BadRequestException('At least one guest is required');
    }
    if (guestCount > capacity) {
        throw new BadRequestException(`This room holds up to ${capacity} guests`);
    }
}
function addHours(startAt, durationHours) {
    validateDuration(durationHours);
    return new Date(startAt.getTime() + durationHours * 60 * 60 * 1000);
}
function getDurationHours(startAt, endAt) {
    return (endAt.getTime() - startAt.getTime()) / (60 * 60 * 1000);
}
function formatMoney(amount, label) {
    if (!Number.isFinite(amount) || amount < 0 || amount > 999999999999.99) {
        throw new BadRequestException(`${label} is invalid`);
    }
    const formattedAmount = amount.toFixed(2);
    if (Number(formattedAmount) !== amount) {
        throw new BadRequestException(`${label} cannot have more than two decimal places`);
    }
    return formattedAmount;
}
//# sourceMappingURL=bookings.service.js.map