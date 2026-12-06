import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  LessThanOrEqual,
  Repository,
} from 'typeorm';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { Booking, BookingStatus } from '../database/entities/booking.entity.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { BookingPolicy } from '../authorization/policies/booking.policy.js';
import { Room } from '../database/entities/room.entity.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';
import type { BookingResponseDto } from './dto/booking-response.dto.js';
import type { BookingStatusCountDto } from './dto/booking-status-count.dto.js';
import type { MonthlyBookingCountDto } from './dto/monthly-booking-count.dto.js';
import type { MonthlyBookingCountQueryDto } from './dto/monthly-booking-count-query.dto.js';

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

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingsRepository: Repository<Booking>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly roomsService: RoomsService,
    private readonly authorization: AuthorizationService,
  ) {}

  async findAll(user: AuthenticatedUser): Promise<BookingResponseDto[]> {
    const query = this.createVisibleBookingsQuery(user).orderBy(
      'booking.startAt',
      'ASC',
    );

    const bookings = await query.getMany();
    return bookings.map(toBookingResponseDto);
  }

  async findOne(
    id: number,
    user: AuthenticatedUser,
  ): Promise<BookingResponseDto> {
    const booking = await this.findVisibleBooking(
      id,
      user,
      this.bookingsRepository,
    );

    return toBookingResponseDto(booking);
  }

  async getStatusCounts(
    user: AuthenticatedUser,
  ): Promise<BookingStatusCountDto[]> {
    if (user.role !== UserRole.STAFF && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only staff or admins can view booking reports',
      );
    }

    const rows = await this.bookingsRepository
      .createQueryBuilder('booking')
      .select('booking.status', 'status')
      .addSelect('COUNT(booking.id)', 'count')
      .groupBy('booking.status')
      .getRawMany<{ status: BookingStatus; count: string }>();
    const countsByStatus = new Map(
      rows.map(({ status, count }) => [status, Number(count)]),
    );

    return Object.values(BookingStatus).map((status) => ({
      status,
      count: countsByStatus.get(status) ?? 0,
    }));
  }

  async getMonthlyBookingCounts(
    query: MonthlyBookingCountQueryDto,
    user: AuthenticatedUser,
  ): Promise<MonthlyBookingCountDto[]> {
    if (user.role !== UserRole.STAFF && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only staff or admins can view booking reports',
      );
    }

    const rows = await this.bookingsRepository
      .createQueryBuilder('booking')
      .select(
        `TO_CHAR(DATE_TRUNC('month', booking.startAt AT TIME ZONE '${reportingTimeZone}'), 'YYYY-MM')`,
        'month',
      )
      .addSelect('COUNT(booking.id)', 'count')
      .addSelect(
        `ROUND(COALESCE(SUM(
          CASE
            WHEN booking.status IN ('${BookingStatus.CONFIRMED}', '${BookingStatus.COMPLETED}') THEN booking.subtotal
            WHEN booking.status = '${BookingStatus.CANCELLED}' THEN booking.cancellation_fee
            ELSE 0
          END
        ), 0), 2)::text`,
        'revenue',
      )
      .where(
        `(CAST(:startDate AS date) AT TIME ZONE '${reportingTimeZone}') <= booking.startAt`,
        { startDate: query.startDate },
      )
      .andWhere(
        `booking.startAt < ((CAST(:endDate AS date) + INTERVAL '1 day') AT TIME ZONE '${reportingTimeZone}')`,
        { endDate: query.endDate },
      )
      .groupBy(
        `DATE_TRUNC('month', booking.startAt AT TIME ZONE '${reportingTimeZone}')`,
      )
      .orderBy('month', 'ASC')
      .getRawMany<{ month: string; count: string; revenue: string }>();
    const valuesByMonth = new Map(
      rows.map(({ month, count, revenue }) => [
        month,
        { count: Number(count), revenue },
      ]),
    );

    return getMonthsInRange(query.startDate, query.endDate).map((month) => ({
      month,
      count: valuesByMonth.get(month)?.count ?? 0,
      revenue: valuesByMonth.get(month)?.revenue ?? '0.00',
    }));
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async completeFinishedBookings(): Promise<void> {
    await this.bookingsRepository.update(
      {
        status: BookingStatus.CONFIRMED,
        endAt: LessThanOrEqual(new Date()),
      },
      { status: BookingStatus.COMPLETED },
    );
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async cancelUnconfirmedBookings(): Promise<void> {
    await this.bookingsRepository.update(
      {
        status: BookingStatus.PENDING,
        startAt: LessThanOrEqual(new Date()),
      },
      {
        status: BookingStatus.CANCELLED,
        cancellationFee: '0.00',
        cancellationReason:
          'Automatically cancelled because it was not confirmed before the booking start time.',
      },
    );
  }

  async create(
    data: CreateBookingDto,
    user: AuthenticatedUser,
  ): Promise<BookingResponseDto> {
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

  async replace(
    id: number,
    data: CreateBookingDto,
    user: AuthenticatedUser,
  ): Promise<BookingResponseDto> {
    return this.update(id, data, user);
  }

  async update(
    id: number,
    data: UpdateBookingDto,
    user: AuthenticatedUser,
  ): Promise<BookingResponseDto> {
    if (Object.keys(data).length === 0) {
      throw new BadRequestException('At least one field is required');
    }
    if (
      (data.subtotal !== undefined || data.cancellationFee !== undefined) &&
      user.role !== UserRole.STAFF &&
      user.role !== UserRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only staff or admins can adjust booking amounts',
      );
    }

    return this.mutateBooking(id, user, async (booking, manager) => {
      const room =
        data.roomId === undefined
          ? booking.room
          : await this.getBookableRoom(
              data.roomId,
              data.guestCount ?? booking.guestCount,
            );
      const startAt =
        data.startAt === undefined
          ? booking.startAt
          : parseStartAt(data.startAt);
      const durationHours =
        data.durationHours ?? getDurationHours(booking.startAt, booking.endAt);
      const guestCount = data.guestCount ?? booking.guestCount;

      validateDuration(durationHours);
      validateGuestCount(guestCount, room.capacity);
      const endAt = addHours(startAt, durationHours);
      if (data.startAt !== undefined || data.durationHours !== undefined) {
        ensureFutureStart(startAt);
      }
      if (
        data.roomId !== undefined ||
        data.startAt !== undefined ||
        data.durationHours !== undefined
      ) {
        validateOperatingHours(startAt, endAt);
      }

      booking.room = room;
      booking.startAt = startAt;
      booking.endAt = endAt;
      booking.guestCount = guestCount;

      const savedBooking = await this.saveWithOverlapCheck(manager, booking);
      const amountChanges: Partial<Booking> = {};
      if (data.subtotal !== undefined) {
        amountChanges.subtotal = formatMoney(data.subtotal, 'Subtotal');
      }
      if (data.cancellationFee !== undefined) {
        amountChanges.cancellationFee = formatMoney(
          data.cancellationFee,
          'Cancellation fee',
        );
      }
      if (Object.keys(amountChanges).length > 0) {
        await manager.update(Booking, savedBooking.id, amountChanges);
      }

      return savedBooking;
    });
  }

  async updateStatus(
    id: number,
    status: BookingStatus.CONFIRMED | BookingStatus.REJECTED,
    user: AuthenticatedUser,
  ): Promise<BookingResponseDto> {
    if (user.role !== UserRole.STAFF && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only staff or admins can confirm or reject bookings',
      );
    }

    return this.mutateBooking(id, user, async (booking, manager) => {
      if (booking.status !== BookingStatus.PENDING) {
        throw new BadRequestException(
          'Only pending bookings can be confirmed or rejected',
        );
      }
      if (booking.startAt <= new Date()) {
        throw new BadRequestException(
          'Pending bookings can only be confirmed or rejected before their start time',
        );
      }

      booking.status = status;
      return manager.save(booking);
    });
  }

  async cancel(
    id: number,
    user: AuthenticatedUser,
  ): Promise<BookingResponseDto> {
    return this.mutateBooking(id, user, async (booking, manager) => {
      if (
        booking.status !== BookingStatus.PENDING &&
        booking.status !== BookingStatus.CONFIRMED
      ) {
        throw new BadRequestException(
          'Only pending or confirmed bookings can be cancelled',
        );
      }

      booking.status = BookingStatus.CANCELLED;
      return manager.save(booking);
    });
  }

  async updateCancellationFee(
    id: number,
    cancellationFee: number,
    user: AuthenticatedUser,
  ): Promise<BookingResponseDto> {
    if (user.role !== UserRole.STAFF && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only staff or admins can adjust cancellation fees',
      );
    }

    return this.mutateBooking(id, user, async (booking, manager) => {
      booking.cancellationFee = formatMoney(
        cancellationFee,
        'Cancellation fee',
      );
      return manager.save(booking);
    });
  }

  private createVisibleBookingsQuery(
    user: AuthenticatedUser,
    repository: Repository<Booking> = this.bookingsRepository,
  ) {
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

  private async findVisibleBooking(
    id: number,
    user: AuthenticatedUser,
    repository: Repository<Booking>,
    lock = false,
  ): Promise<Booking> {
    const query = this.createVisibleBookingsQuery(user, repository).andWhere(
      'booking.id = :id',
      { id },
    );

    if (lock) {
      query.setLock('pessimistic_write', undefined, ['booking']);
    }

    const booking = await query.getOne();
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }

    return booking;
  }

  private async getBookableRoom(
    roomId: number,
    guestCount: number,
  ): Promise<Room> {
    const room = await this.roomsService.findById(roomId);
    validateGuestCount(guestCount, room.capacity);
    return room;
  }

  private async saveBooking(
    booking: Booking,
    user: AuthenticatedUser,
  ): Promise<BookingResponseDto> {
    const savedBooking = await this.dataSource.transaction((manager) =>
      this.saveWithOverlapCheck(manager, booking),
    );
    return this.findOne(savedBooking.id, user);
  }

  private async mutateBooking(
    id: number,
    user: AuthenticatedUser,
    update: (booking: Booking, manager: EntityManager) => Promise<Booking>,
  ): Promise<BookingResponseDto> {
    const savedBooking = await this.dataSource.transaction(async (manager) => {
      const booking = await this.findVisibleBooking(
        id,
        user,
        manager.getRepository(Booking),
        true,
      );
      await this.authorization.authorize(
        BookingPolicy,
        'update',
        user,
        booking,
      );

      return update(booking, manager);
    });

    return this.findOne(savedBooking.id, user);
  }

  private async saveWithOverlapCheck(
    manager: EntityManager,
    booking: Booking,
  ): Promise<Booking> {
    if (
      booking.status === BookingStatus.PENDING ||
      booking.status === BookingStatus.CONFIRMED
    ) {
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
        throw new ConflictException(
          'This room is no longer available for the selected time.',
        );
      }
    }

    return manager.save(booking);
  }
}

function toBookingResponseDto(booking: Booking): BookingResponseDto {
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

function getMonthsInRange(startDate: string, endDate: string): string[] {
  let year = Number(startDate.slice(0, 4));
  let month = Number(startDate.slice(5, 7));
  const endYear = Number(endDate.slice(0, 4));
  const endMonth = Number(endDate.slice(5, 7));
  const months: string[] = [];

  while (year < endYear || (year === endYear && month <= endMonth)) {
    months.push(
      `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`,
    );
    month += 1;
    if (month > 12) {
      year += 1;
      month = 1;
    }
  }

  return months;
}

function parseStartAt(value: string): Date {
  const startAt = new Date(value);

  if (Number.isNaN(startAt.getTime())) {
    throw new BadRequestException('Booking start time is invalid');
  }

  return startAt;
}

function ensureFutureStart(startAt: Date): void {
  if (startAt.getTime() <= Date.now()) {
    throw new BadRequestException('Booking start time must be in the future');
  }
}

function validateDuration(durationHours: number): void {
  if (
    !Number.isInteger(durationHours) ||
    durationHours < 1 ||
    durationHours > 8
  ) {
    throw new BadRequestException(
      'Booking duration must be between 1 and 8 hours',
    );
  }
}

function validateOperatingHours(startAt: Date, endAt: Date): void {
  const start = getBangkokDateTime(startAt);
  const end = getBangkokDateTime(endAt);

  if (
    start.date !== end.date ||
    start.minuteOfDay < 8 * 60 ||
    end.minuteOfDay > 22 * 60
  ) {
    throw new BadRequestException(
      'Bookings must start and end between 08:00 and 22:00 Bangkok time on the same day',
    );
  }
}

function getBangkokDateTime(date: Date): {
  date: string;
  minuteOfDay: number;
} {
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
    minuteOfDay:
      Number(hour) * 60 +
      Number(minute) +
      Number(second) / 60 +
      date.getUTCMilliseconds() / 60_000,
  };
}

function validateGuestCount(guestCount: number, capacity: number): void {
  if (!Number.isInteger(guestCount) || guestCount < 1) {
    throw new BadRequestException('At least one guest is required');
  }

  if (guestCount > capacity) {
    throw new BadRequestException(`This room holds up to ${capacity} guests`);
  }
}

function addHours(startAt: Date, durationHours: number): Date {
  validateDuration(durationHours);
  return new Date(startAt.getTime() + durationHours * 60 * 60 * 1000);
}

function getDurationHours(startAt: Date, endAt: Date): number {
  return (endAt.getTime() - startAt.getTime()) / (60 * 60 * 1000);
}

function formatMoney(amount: number, label: string): string {
  if (!Number.isFinite(amount) || amount < 0 || amount > 999999999999.99) {
    throw new BadRequestException(`${label} is invalid`);
  }

  const formattedAmount = amount.toFixed(2);
  if (Number(formattedAmount) !== amount) {
    throw new BadRequestException(
      `${label} cannot have more than two decimal places`,
    );
  }

  return formattedAmount;
}
