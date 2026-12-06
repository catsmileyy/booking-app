import { jest } from '@jest/globals';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { FindOperator, QueryFailedError } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Booking, BookingStatus } from '../database/entities/booking.entity.js';
import { Room } from '../database/entities/room.entity.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { BookingsService } from './bookings.service.js';
import { MonthlyBookingCountQueryDto } from './dto/monthly-booking-count-query.dto.js';

describe('BookingsService', () => {
  let service: BookingsService;
  let dataSource: {
    transaction: ReturnType<typeof jest.fn>;
  };
  let entityManager: {
    createQueryBuilder: ReturnType<typeof jest.fn>;
    getRepository: ReturnType<typeof jest.fn>;
    save: ReturnType<typeof jest.fn>;
    update: ReturnType<typeof jest.fn>;
  };
  let bookingsRepository: {
    create: ReturnType<typeof jest.fn>;
    createQueryBuilder: ReturnType<typeof jest.fn>;
    update: ReturnType<typeof jest.fn>;
  };
  let roomsService: {
    findById: ReturnType<typeof jest.fn>;
  };
  let queryBuilder: {
    leftJoinAndSelect: ReturnType<typeof jest.fn>;
    leftJoin: ReturnType<typeof jest.fn>;
    where: ReturnType<typeof jest.fn>;
    select: ReturnType<typeof jest.fn>;
    addSelect: ReturnType<typeof jest.fn>;
    groupBy: ReturnType<typeof jest.fn>;
    setLock: ReturnType<typeof jest.fn>;
    andWhere: ReturnType<typeof jest.fn>;
    orderBy: ReturnType<typeof jest.fn>;
    getOne: ReturnType<typeof jest.fn>;
    getMany: ReturnType<typeof jest.fn>;
    getRawMany: ReturnType<typeof jest.fn>;
  };
  let overlapQueryBuilder: {
    select: ReturnType<typeof jest.fn>;
    where: ReturnType<typeof jest.fn>;
    andWhere: ReturnType<typeof jest.fn>;
    getOne: ReturnType<typeof jest.fn>;
  };

  const room = {
    id: 1,
    name: 'Cedar Room',
    capacity: 8,
    hourlyRate: '45.00',
    amenities: ['Whiteboard'],
  } as Room;
  const customer = {
    id: 7,
    username: 'customer',
    name: 'Customer',
    role: UserRole.CUSTOMER,
  };

  beforeEach(async () => {
    queryBuilder = {
      leftJoinAndSelect: jest.fn(),
      leftJoin: jest.fn(),
      where: jest.fn(),
      select: jest.fn(),
      addSelect: jest.fn(),
      groupBy: jest.fn(),
      setLock: jest.fn(),
      andWhere: jest.fn(),
      orderBy: jest.fn(),
      getOne: jest.fn(),
      getMany: jest.fn(),
      getRawMany: jest.fn(),
    };
    queryBuilder.leftJoinAndSelect.mockReturnValue(queryBuilder);
    queryBuilder.leftJoin.mockReturnValue(queryBuilder);
    queryBuilder.where.mockReturnValue(queryBuilder);
    queryBuilder.select.mockReturnValue(queryBuilder);
    queryBuilder.addSelect.mockReturnValue(queryBuilder);
    queryBuilder.groupBy.mockReturnValue(queryBuilder);
    queryBuilder.setLock.mockReturnValue(queryBuilder);
    queryBuilder.andWhere.mockReturnValue(queryBuilder);
    queryBuilder.orderBy.mockReturnValue(queryBuilder);

    overlapQueryBuilder = {
      select: jest.fn(),
      where: jest.fn(),
      andWhere: jest.fn(),
      getOne: jest.fn().mockResolvedValue(null),
    };
    overlapQueryBuilder.select.mockReturnValue(overlapQueryBuilder);
    overlapQueryBuilder.where.mockReturnValue(overlapQueryBuilder);
    overlapQueryBuilder.andWhere.mockReturnValue(overlapQueryBuilder);

    bookingsRepository = {
      create: jest.fn((data) => data),
      createQueryBuilder: jest.fn(() => queryBuilder),
      update: jest.fn().mockResolvedValue({ affected: 0 }),
    };
    entityManager = {
      createQueryBuilder: jest.fn(() => overlapQueryBuilder),
      getRepository: jest.fn(() => bookingsRepository),
      save: jest.fn(async (booking) => ({
        ...booking,
        id: booking.id ?? 1,
      })),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    dataSource = {
      transaction: jest.fn(async (callback) => callback(entityManager)),
    };
    roomsService = {
      findById: jest.fn().mockResolvedValue(room),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        {
          provide: getRepositoryToken(Booking),
          useValue: bookingsRepository,
        },
        { provide: getDataSourceToken(), useValue: dataSource },
        { provide: RoomsService, useValue: roomsService },
        {
          provide: AuthorizationService,
          useValue: { authorize: jest.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
  });

  it('persists bookings with a duration-derived end time', async () => {
    const startAt = '2030-01-02T09:00:00Z';
    const savedBooking = {
      id: 1,
      customer,
      room,
      startAt: new Date(startAt),
      endAt: new Date('2030-01-02T12:00:00Z'),
      guestCount: 4,
      status: 'PENDING',
      subtotal: '135.00',
      cancellationFee: '13.50',
    };
    queryBuilder.getOne.mockResolvedValue(savedBooking);

    const response = await service.create(
      {
        roomId: room.id,
        startAt,
        durationHours: 3,
        guestCount: 4,
      },
      customer,
    );

    expect(response).toMatchObject({
      id: savedBooking.id,
      customer: { id: customer.id, username: customer.username },
      room: { id: room.id, name: room.name },
      startAt: savedBooking.startAt,
      endAt: savedBooking.endAt,
      status: BookingStatus.PENDING,
    });

    expect(response.customer).not.toHaveProperty('email');
    expect(response.customer).not.toHaveProperty('passwordHash');
    expect(response.room).not.toHaveProperty('description');

    expect(bookingsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        room,
        startAt: new Date(startAt),
        endAt: new Date('2030-01-02T12:00:00Z'),
        guestCount: 4,
      }),
    );
    expect(bookingsRepository.create.mock.calls[0][0]).not.toHaveProperty(
      'durationHours',
    );
    expect(bookingsRepository.create.mock.calls[0][0]).not.toHaveProperty(
      'subtotal',
    );
    expect(bookingsRepository.create.mock.calls[0][0]).not.toHaveProperty(
      'cancellationFee',
    );
    expect(entityManager.save).toHaveBeenCalledTimes(1);
    expect(overlapQueryBuilder.andWhere).toHaveBeenCalledWith(
      'existing.startAt < :requestedEndAt',
      { requestedEndAt: new Date('2030-01-02T12:00:00Z') },
    );
    expect(overlapQueryBuilder.andWhere).toHaveBeenCalledWith(
      'existing.endAt > :requestedStartAt',
      { requestedStartAt: new Date(startAt) },
    );
  });

  it('lets staff update booking details and manually override both amounts', async () => {
    const booking = {
      id: 1,
      customer,
      room,
      startAt: new Date('2030-01-02T02:00:00Z'),
      endAt: new Date('2030-01-02T03:00:00Z'),
      guestCount: 2,
      status: BookingStatus.PENDING,
      subtotal: '45.00',
      cancellationFee: '4.50',
    } as Booking;
    queryBuilder.getOne.mockResolvedValue(booking);

    await service.update(
      booking.id,
      {
        startAt: '2030-01-02T04:00:00Z',
        durationHours: 2,
        subtotal: 120,
        cancellationFee: 7.5,
      },
      {
        id: 8,
        username: 'staff',
        role: UserRole.STAFF,
      },
    );

    expect(entityManager.save).toHaveBeenCalledTimes(1);
    expect(entityManager.update).toHaveBeenCalledWith(Booking, booking.id, {
      subtotal: '120.00',
      cancellationFee: '7.50',
    });
  });

  it('does not allow customers to override booking amounts', async () => {
    await expect(
      service.update(1, { subtotal: 0 }, customer),
    ).rejects.toThrow('Only staff or admins can adjust booking amounts');
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('allows bookings through the 22:00 Bangkok closing time', async () => {
    const startAt = '2030-01-02T14:00:00Z';
    const savedBooking = {
      id: 1,
      customer,
      room,
      startAt: new Date(startAt),
      endAt: new Date('2030-01-02T15:00:00Z'),
      guestCount: 1,
      status: 'PENDING',
      subtotal: '90.00',
    };
    queryBuilder.getOne.mockResolvedValue(savedBooking);

    await expect(
      service.create(
        {
          roomId: room.id,
          startAt,
          durationHours: 1,
          guestCount: 1,
        },
        customer,
      ),
    ).resolves.toMatchObject({
      id: savedBooking.id,
      startAt: savedBooking.startAt,
      endAt: savedBooking.endAt,
      room: { id: room.id, name: room.name },
    });
  });

  it('allows bookings starting at 08:00 Bangkok time', async () => {
    const startAt = '2030-01-02T01:00:00Z';
    const endAt = '2030-01-02T02:00:00Z';
    queryBuilder.getOne.mockResolvedValue({
      id: 1,
      customer,
      room,
      startAt: new Date(startAt),
      endAt: new Date(endAt),
      guestCount: 1,
      status: BookingStatus.PENDING,
      subtotal: '35.00',
    });

    await expect(
      service.create(
        {
          roomId: room.id,
          startAt,
          durationHours: 1,
          guestCount: 1,
        },
        customer,
      ),
    ).resolves.toMatchObject({
      startAt: new Date(startAt),
      endAt: new Date(endAt),
    });
  });

  it.each([
    {
      label: 'before opening',
      startAt: '2030-01-02T00:00:00Z',
      durationHours: 1,
    },
    {
      label: 'starting at closing',
      startAt: '2030-01-02T15:00:00Z',
      durationHours: 1,
    },
    {
      label: 'ending after closing',
      startAt: '2030-01-02T14:00:00Z',
      durationHours: 2,
    },
  ])('rejects bookings $label', async ({ startAt, durationHours }) => {
    await expect(
      service.create(
        {
          roomId: room.id,
          startAt,
          durationHours,
          guestCount: 1,
        },
        customer,
      ),
    ).rejects.toThrow(
      'Bookings must start and end between 08:00 and 22:00 Bangkok time on the same day',
    );
    expect(bookingsRepository.create).not.toHaveBeenCalled();
  });

  it('lets staff view bookings for all rooms', async () => {
    queryBuilder.getMany.mockResolvedValue([]);

    await expect(
      service.findAll({
        id: 8,
        username: 'staff',
        role: UserRole.STAFF,
      }),
    ).resolves.toEqual([]);

    expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledTimes(2);
    expect(queryBuilder.andWhere).not.toHaveBeenCalled();
  });

  it('returns counts for every booking status in stable order', async () => {
    queryBuilder.getRawMany.mockResolvedValue([
      { status: BookingStatus.CONFIRMED, count: '3' },
      { status: BookingStatus.PENDING, count: '2' },
    ]);

    await expect(
      service.getStatusCounts({
        id: 8,
        username: 'staff',
        role: UserRole.STAFF,
      }),
    ).resolves.toEqual([
      { status: BookingStatus.PENDING, count: 2 },
      { status: BookingStatus.CONFIRMED, count: 3 },
      { status: BookingStatus.REJECTED, count: 0 },
      { status: BookingStatus.CANCELLED, count: 0 },
      { status: BookingStatus.COMPLETED, count: 0 },
    ]);

    expect(bookingsRepository.createQueryBuilder).toHaveBeenCalledWith(
      'booking',
    );
    expect(queryBuilder.select).toHaveBeenCalledWith(
      'booking.status',
      'status',
    );
    expect(queryBuilder.addSelect).toHaveBeenCalledWith(
      'COUNT(booking.id)',
      'count',
    );
    expect(queryBuilder.groupBy).toHaveBeenCalledWith('booking.status');
  });

  it('marks confirmed bookings completed once their end time has passed', async () => {
    await service.completeFinishedBookings();

    expect(bookingsRepository.update).toHaveBeenCalledTimes(1);
    const [criteria, update] = bookingsRepository.update.mock.calls[0];
    expect(criteria.status).toBe(BookingStatus.CONFIRMED);
    expect(criteria.endAt).toBeInstanceOf(FindOperator);
    expect(criteria.endAt.type).toBe('lessThanOrEqual');
    expect(criteria.endAt.value).toBeInstanceOf(Date);
    expect(update).toEqual({ status: BookingStatus.COMPLETED });
  });

  it('cancels expired pending bookings and waives their cancellation fee', async () => {
    await service.cancelUnconfirmedBookings();

    expect(bookingsRepository.update).toHaveBeenCalledTimes(1);
    const [criteria, update] = bookingsRepository.update.mock.calls[0];
    expect(criteria.status).toBe(BookingStatus.PENDING);
    expect(criteria.startAt).toBeInstanceOf(FindOperator);
    expect(criteria.startAt.type).toBe('lessThanOrEqual');
    expect(criteria.startAt.value).toBeInstanceOf(Date);
    expect(update).toEqual({
      status: BookingStatus.CANCELLED,
      cancellationFee: '0.00',
      cancellationReason:
        'Automatically cancelled because it was not confirmed before the booking start time.',
    });
  });

  it('rejects customers from viewing booking status reports', async () => {
    await expect(service.getStatusCounts(customer)).rejects.toThrow(
      'Only staff or admins can view booking reports',
    );
    expect(bookingsRepository.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('returns monthly booking counts grouped by start month', async () => {
    queryBuilder.getRawMany.mockResolvedValue([
      { month: '2030-01', count: '6', revenue: '125.50' },
      { month: '2030-03', count: '9', revenue: '45.00' },
    ]);

    await expect(
      service.getMonthlyBookingCounts(
        { startDate: '2030-01-15', endDate: '2030-03-15' },
        { id: 8, username: 'staff', role: UserRole.STAFF },
      ),
    ).resolves.toEqual([
      { month: '2030-01', count: 6, revenue: '125.50' },
      { month: '2030-02', count: 0, revenue: '0.00' },
      { month: '2030-03', count: 9, revenue: '45.00' },
    ]);

    expect(queryBuilder.addSelect).toHaveBeenCalledWith(
      expect.stringContaining(
        `WHEN booking.status IN ('${BookingStatus.CONFIRMED}', '${BookingStatus.COMPLETED}') THEN booking.subtotal`,
      ),
      'revenue',
    );
    expect(queryBuilder.addSelect).toHaveBeenCalledWith(
      expect.stringContaining(
        `WHEN booking.status = '${BookingStatus.CANCELLED}' THEN booking.cancellation_fee`,
      ),
      'revenue',
    );
    expect(queryBuilder.select).toHaveBeenCalledWith(
      expect.stringContaining(
        "DATE_TRUNC('month', booking.startAt AT TIME ZONE 'Asia/Bangkok')",
      ),
      'month',
    );
    expect(queryBuilder.where).toHaveBeenCalledWith(
      expect.stringContaining('CAST(:startDate AS date)'),
      { startDate: '2030-01-15' },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      expect.stringContaining("CAST(:endDate AS date) + INTERVAL '1 day'"),
      { endDate: '2030-03-15' },
    );
    expect(queryBuilder.groupBy).toHaveBeenCalledWith(
      expect.stringContaining("DATE_TRUNC('month'"),
    );
    expect(queryBuilder.orderBy).toHaveBeenCalledWith('month', 'ASC');
  });

  it('rejects customers from viewing monthly booking reports', async () => {
    await expect(
      service.getMonthlyBookingCounts(
        { startDate: '2030-01-01', endDate: '2030-12-31' },
        customer,
      ),
    ).rejects.toThrow('Only staff or admins can view booking reports');
    expect(bookingsRepository.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('validates monthly report dates and date-range order', async () => {
    const validRange = plainToInstance(MonthlyBookingCountQueryDto, {
      startDate: '2030-01-01',
      endDate: '2030-01-31',
    });
    const invalidRange = plainToInstance(MonthlyBookingCountQueryDto, {
      startDate: '2030-02-01',
      endDate: '2030-01-31',
    });
    const invalidDate = plainToInstance(MonthlyBookingCountQueryDto, {
      startDate: '2030-02-30',
      endDate: '2030-03-01',
    });

    await expect(validate(validRange)).resolves.toHaveLength(0);
    await expect(validate(invalidRange)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'endDate' }),
      ]),
    );
    await expect(validate(invalidDate)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'startDate' }),
      ]),
    );
  });

  it('derives duration from the stored timestamps when updating without a duration', async () => {
    const booking = {
      id: 3,
      customer,
      room,
      startAt: new Date('2030-01-02T09:00:00Z'),
      endAt: new Date('2030-01-02T12:00:00Z'),
      guestCount: 2,
      status: 'PENDING',
      subtotal: '135.00',
    } as Booking;
    queryBuilder.getOne.mockResolvedValue(booking);
    await service.update(booking.id, { guestCount: 3 }, customer);

    expect(entityManager.save).toHaveBeenCalledWith(
      expect.objectContaining({
        startAt: booking.startAt,
        endAt: booking.endAt,
        guestCount: 3,
        subtotal: '135.00',
      }),
    );
    expect(entityManager.save.mock.calls[0][0]).not.toHaveProperty(
      'durationHours',
    );
  });

  it('lets staff waive the calculated cancellation fee', async () => {
    const booking = {
      id: 4,
      customer,
      room,
      startAt: new Date('2030-01-02T09:00:00Z'),
      endAt: new Date('2030-01-02T12:00:00Z'),
      guestCount: 2,
      status: 'PENDING',
      subtotal: '135.00',
      cancellationFee: '13.50',
    } as Booking;
    queryBuilder.getOne.mockResolvedValue(booking);
    await service.updateCancellationFee(booking.id, 0, {
      id: 8,
      username: 'staff',
      role: UserRole.STAFF,
    });

    expect(entityManager.save).toHaveBeenCalledWith(
      expect.objectContaining({ cancellationFee: '0.00' }),
    );
    await expect(
      service.updateCancellationFee(booking.id, 0, customer),
    ).rejects.toThrow('Only staff or admins can adjust cancellation fees');
  });

  it('updates the end time when duration changes and leaves pricing to the database', async () => {
    const booking = {
      id: 5,
      customer,
      room,
      startAt: new Date('2030-01-02T09:00:00Z'),
      endAt: new Date('2030-01-02T12:00:00Z'),
      guestCount: 2,
      status: 'PENDING',
      subtotal: '135.00',
      cancellationFee: '13.50',
    } as Booking;
    queryBuilder.getOne.mockResolvedValue(booking);
    await service.update(
      booking.id,
      { durationHours: 2 },
      { id: 8, username: 'staff', role: UserRole.STAFF },
    );

    expect(entityManager.save).toHaveBeenCalledWith(
      expect.objectContaining({
        startAt: booking.startAt,
        endAt: new Date('2030-01-02T11:00:00Z'),
      }),
    );
  });

  it('rejects rescheduling a booking past the 22:00 Bangkok closing time', async () => {
    const booking = {
      id: 5,
      customer,
      room,
      startAt: new Date('2030-01-02T13:00:00Z'),
      endAt: new Date('2030-01-02T14:00:00Z'),
      guestCount: 2,
      status: 'PENDING',
      subtotal: '135.00',
      cancellationFee: '13.50',
    } as Booking;
    queryBuilder.getOne.mockResolvedValue(booking);

    await expect(
      service.update(
        booking.id,
        { durationHours: 3 },
        { id: 8, username: 'staff', role: UserRole.STAFF },
      ),
    ).rejects.toThrow(
      'Bookings must start and end between 08:00 and 22:00 Bangkok time on the same day',
    );
    expect(entityManager.save).not.toHaveBeenCalled();
  });

  it('cancels a pending booking without deleting it', async () => {
    const booking = {
      id: 6,
      customer,
      room,
      startAt: new Date('2030-01-02T09:00:00Z'),
      endAt: new Date('2030-01-02T10:00:00Z'),
      guestCount: 2,
      status: 'PENDING',
      subtotal: '45.00',
      cancellationFee: '4.50',
    } as Booking;
    queryBuilder.getOne.mockResolvedValue(booking);
    await expect(service.cancel(booking.id, customer)).resolves.toMatchObject({
      status: 'CANCELLED',
      cancellationFee: '4.50',
    });
    expect(entityManager.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'CANCELLED' }),
    );
  });

  it('allows staff to confirm or reject only pending bookings', async () => {
    const booking = {
      id: 8,
      customer,
      room,
      startAt: new Date('2030-01-02T09:00:00Z'),
      endAt: new Date('2030-01-02T10:00:00Z'),
      guestCount: 2,
      status: BookingStatus.PENDING,
      subtotal: '45.00',
      cancellationFee: '4.50',
    } as Booking;
    queryBuilder.getOne.mockResolvedValue(booking);

    await expect(
      service.updateStatus(booking.id, BookingStatus.CONFIRMED, {
        id: 8,
        username: 'staff',
        role: UserRole.STAFF,
      }),
    ).resolves.toMatchObject({ status: BookingStatus.CONFIRMED });

    expect(queryBuilder.setLock).toHaveBeenCalledWith(
      'pessimistic_write',
      undefined,
      ['booking'],
    );
    expect(entityManager.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: BookingStatus.CONFIRMED }),
    );
  });

  it('does not allow staff to confirm or reject a booking after its start time', async () => {
    const booking = {
      id: 10,
      customer,
      room,
      startAt: new Date(Date.now() - 60_000),
      endAt: new Date(Date.now() + 3_540_000),
      guestCount: 2,
      status: BookingStatus.PENDING,
      subtotal: '45.00',
      cancellationFee: '4.50',
    } as Booking;
    queryBuilder.getOne.mockResolvedValue(booking);

    await expect(
      service.updateStatus(booking.id, BookingStatus.CONFIRMED, {
        id: 8,
        username: 'staff',
        role: UserRole.STAFF,
      }),
    ).rejects.toThrow(
      'Pending bookings can only be confirmed or rejected before their start time',
    );
    expect(entityManager.save).not.toHaveBeenCalled();
  });

  it('rejects invalid booking status transitions', async () => {
    const booking = {
      id: 9,
      customer,
      room,
      startAt: new Date('2030-01-02T09:00:00Z'),
      endAt: new Date('2030-01-02T10:00:00Z'),
      guestCount: 2,
      status: BookingStatus.CONFIRMED,
      subtotal: '45.00',
      cancellationFee: '4.50',
    } as Booking;
    queryBuilder.getOne.mockResolvedValue(booking);

    await expect(
      service.updateStatus(booking.id, BookingStatus.REJECTED, {
        id: 8,
        username: 'admin',
        role: UserRole.ADMIN,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(entityManager.save).not.toHaveBeenCalled();
  });

  it('rejects cancelling a booking that is not pending or confirmed', async () => {
    const booking = {
      id: 7,
      customer,
      room,
      startAt: new Date('2030-01-02T09:00:00Z'),
      endAt: new Date('2030-01-02T10:00:00Z'),
      guestCount: 2,
      status: 'REJECTED',
      subtotal: '45.00',
      cancellationFee: '4.50',
    } as Booking;
    queryBuilder.getOne.mockResolvedValue(booking);

    await expect(service.cancel(booking.id, customer)).rejects.toThrow(
      'Only pending or confirmed bookings can be cancelled',
    );
    expect(entityManager.save).not.toHaveBeenCalled();
  });

  it('leaves exclusion constraint errors for the global database error mapper', async () => {
    const driverError = Object.assign(
      new Error('Exclusion constraint violation'),
      {
        code: '23P01',
        constraint: 'bookings_room_time_no_overlap',
      },
    );
    const queryError = new QueryFailedError('INSERT', [], driverError);
    entityManager.save.mockRejectedValue(queryError);

    await expect(
      service.create(
        {
          roomId: room.id,
          startAt: '2030-01-02T09:00:00Z',
          durationHours: 1,
          guestCount: 1,
        },
        customer,
      ),
    ).rejects.toBe(queryError);
  });

  it('rejects an overlapping interval inside the booking transaction', async () => {
    overlapQueryBuilder.getOne.mockResolvedValue({ id: 22 });

    await expect(
      service.create(
        {
          roomId: room.id,
          startAt: '2030-01-02T09:00:00Z',
          durationHours: 1,
          guestCount: 1,
        },
        customer,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(entityManager.save).not.toHaveBeenCalled();
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
  });

  it('rejects a guest count above the room capacity before persisting', async () => {
    await expect(
      service.create(
        {
          roomId: room.id,
          startAt: '2030-01-02T09:00:00Z',
          durationHours: 1,
          guestCount: 9,
        },
        customer,
      ),
    ).rejects.toThrow('This room holds up to 8 guests');

    expect(entityManager.save).not.toHaveBeenCalled();
  });
});
