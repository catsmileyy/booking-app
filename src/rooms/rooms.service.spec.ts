import { jest } from '@jest/globals';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { Booking, BookingStatus } from '../database/entities/booking.entity.js';
import { Room } from '../database/entities/room.entity.js';
import { RoomSortField, SortDirection } from './dto/find-rooms-query.dto.js';
import { RoomsService } from './rooms.service.js';

describe('RoomsService', () => {
  let service: RoomsService;
  let roomsRepository: {
    create: ReturnType<typeof jest.fn>;
    createQueryBuilder: ReturnType<typeof jest.fn>;
    find: ReturnType<typeof jest.fn>;
    findOneBy: ReturnType<typeof jest.fn>;
    save: ReturnType<typeof jest.fn>;
    remove: ReturnType<typeof jest.fn>;
  };
  let bookingsRepository: {
    createQueryBuilder: ReturnType<typeof jest.fn>;
  };
  let queryBuilder: {
    innerJoin: ReturnType<typeof jest.fn>;
    select: ReturnType<typeof jest.fn>;
    addSelect: ReturnType<typeof jest.fn>;
    where: ReturnType<typeof jest.fn>;
    andWhere: ReturnType<typeof jest.fn>;
    orderBy: ReturnType<typeof jest.fn>;
    getRawMany: ReturnType<typeof jest.fn>;
  };
  let roomsQueryBuilder: {
    where: ReturnType<typeof jest.fn>;
    andWhere: ReturnType<typeof jest.fn>;
    orderBy: ReturnType<typeof jest.fn>;
    skip: ReturnType<typeof jest.fn>;
    take: ReturnType<typeof jest.fn>;
    getManyAndCount: ReturnType<typeof jest.fn>;
  };

  const room = { id: 1 } as Room;

  beforeEach(async () => {
    queryBuilder = {
      innerJoin: jest.fn(),
      select: jest.fn(),
      addSelect: jest.fn(),
      where: jest.fn(),
      andWhere: jest.fn(),
      orderBy: jest.fn(),
      getRawMany: jest.fn(),
    };
    queryBuilder.innerJoin.mockReturnValue(queryBuilder);
    queryBuilder.select.mockReturnValue(queryBuilder);
    queryBuilder.addSelect.mockReturnValue(queryBuilder);
    queryBuilder.where.mockReturnValue(queryBuilder);
    queryBuilder.andWhere.mockReturnValue(queryBuilder);
    queryBuilder.orderBy.mockReturnValue(queryBuilder);
    roomsQueryBuilder = {
      where: jest.fn(),
      andWhere: jest.fn(),
      orderBy: jest.fn(),
      skip: jest.fn(),
      take: jest.fn(),
      getManyAndCount: jest.fn(),
    };
    roomsQueryBuilder.where.mockReturnValue(roomsQueryBuilder);
    roomsQueryBuilder.andWhere.mockReturnValue(roomsQueryBuilder);
    roomsQueryBuilder.orderBy.mockReturnValue(roomsQueryBuilder);
    roomsQueryBuilder.skip.mockReturnValue(roomsQueryBuilder);
    roomsQueryBuilder.take.mockReturnValue(roomsQueryBuilder);

    roomsRepository = {
      create: jest.fn((data) => data),
      createQueryBuilder: jest.fn(() => roomsQueryBuilder),
      find: jest.fn(),
      findOneBy: jest.fn().mockResolvedValue(room),
      save: jest.fn(),
      remove: jest.fn(),
    };
    bookingsRepository = {
      createQueryBuilder: jest.fn(() => queryBuilder),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoomsService,
        {
          provide: getRepositoryToken(Room),
          useValue: roomsRepository,
        },
        {
          provide: getRepositoryToken(Booking),
          useValue: bookingsRepository,
        },
      ],
    }).compile();

    service = module.get<RoomsService>(RoomsService);
  });

  it('returns blocking booking intervals overlapping a Bangkok calendar date', async () => {
    queryBuilder.getRawMany.mockResolvedValue([
      {
        startAt: new Date('2030-06-14T17:00:00.000Z'),
        endAt: new Date('2030-06-14T18:00:00.000Z'),
      },
    ]);

    await expect(
      service.findUnavailableIntervals(1, '2030-06-15'),
    ).resolves.toEqual([
      {
        startAt: '2030-06-14T17:00:00.000Z',
        endAt: '2030-06-14T18:00:00.000Z',
      },
    ]);

    expect(queryBuilder.innerJoin).toHaveBeenCalledWith('booking.room', 'room');
    expect(queryBuilder.select).toHaveBeenCalledWith(
      'GREATEST(booking.startAt, :dayStart)',
      'startAt',
    );
    expect(queryBuilder.addSelect).toHaveBeenCalledWith(
      'LEAST(booking.endAt, :dayEnd)',
      'endAt',
    );
    expect(queryBuilder.where).toHaveBeenCalledWith('room.id = :roomId', {
      roomId: 1,
    });
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'booking.status IN (:...statuses)',
      { statuses: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'booking.startAt < :dayEnd',
      { dayEnd: new Date('2030-06-15T17:00:00.000Z') },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'booking.endAt > :dayStart',
      { dayStart: new Date('2030-06-14T17:00:00.000Z') },
    );
  });

  it('calculates the final four-digit date range without overflowing', async () => {
    queryBuilder.getRawMany.mockResolvedValue([]);

    await expect(
      service.findUnavailableIntervals(1, '9999-12-31'),
    ).resolves.toEqual([]);

    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'booking.startAt < :dayEnd',
      { dayEnd: new Date('9999-12-31T17:00:00.000Z') },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'booking.endAt > :dayStart',
      { dayStart: new Date('9999-12-30T17:00:00.000Z') },
    );
  });

  it('returns every room in ascending ID order without filters or pagination', async () => {
    roomsRepository.find.mockResolvedValue([room]);

    await expect(service.findAll()).resolves.toEqual([room]);
    expect(roomsRepository.find).toHaveBeenCalledWith({
      order: { id: 'ASC' },
    });
    expect(roomsRepository.createQueryBuilder).not.toHaveBeenCalled();
  });

  it('applies room search, capacity, price, amenity, pagination, and sorting filters', async () => {
    roomsQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

    await service.filter({
      search: ' Cedar ',
      minCapacity: 8,
      maxCapacity: 16,
      minHourlyRate: 20,
      maxHourlyRate: 100,
      amenity: 'Whiteboard',
      page: 2,
      pageSize: 5,
      sortBy: RoomSortField.HOURLY_RATE,
      sortOrder: SortDirection.DESC,
    });

    expect(roomsQueryBuilder.where).toHaveBeenCalledWith(
      '(room.name ILIKE :search OR room.description ILIKE :search)',
      { search: '%Cedar%' },
    );
    expect(roomsQueryBuilder.andWhere).toHaveBeenCalledWith(
      'room.capacity >= :minCapacity',
      { minCapacity: 8 },
    );
    expect(roomsQueryBuilder.andWhere).toHaveBeenCalledWith(
      'room.capacity <= :maxCapacity',
      { maxCapacity: 16 },
    );
    expect(roomsQueryBuilder.andWhere).toHaveBeenCalledWith(
      'room.hourlyRate >= :minHourlyRate',
      { minHourlyRate: 20 },
    );
    expect(roomsQueryBuilder.andWhere).toHaveBeenCalledWith(
      'room.hourlyRate <= :maxHourlyRate',
      { maxHourlyRate: 100 },
    );
    expect(roomsQueryBuilder.andWhere).toHaveBeenCalledWith(
      'room.amenities @> CAST(:amenity AS jsonb)',
      { amenity: '["Whiteboard"]' },
    );
    expect(roomsQueryBuilder.orderBy).toHaveBeenCalledWith(
      'room.hourlyRate',
      SortDirection.DESC,
    );
    expect(roomsQueryBuilder.skip).toHaveBeenCalledWith(5);
    expect(roomsQueryBuilder.take).toHaveBeenCalledWith(5);
  });

  it('creates rooms with a fixed two-decimal hourly rate', async () => {
    roomsRepository.save.mockResolvedValue(room);
    const data = {
      name: 'New Room',
      description: 'A new room',
      capacity: 6,
      hourlyRate: 25.5,
      amenities: ['Display'],
    };

    await service.create(data);

    expect(roomsRepository.create).toHaveBeenCalledWith({
      ...data,
      hourlyRate: '25.50',
    });
  });

  it('updates room fields and hourly rate', async () => {
    const existingRoom = { id: room.id, name: 'Room' } as Room;
    roomsRepository.findOneBy.mockResolvedValue(existingRoom);
    roomsRepository.save.mockResolvedValue(existingRoom);

    await service.update(1, { capacity: 12, hourlyRate: 40 });

    expect(roomsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ capacity: 12, hourlyRate: '40.00' }),
    );
  });

  it('finds rooms by ID without requiring an active flag', async () => {
    await expect(service.findById(1)).resolves.toBe(room);
    expect(roomsRepository.findOneBy).toHaveBeenCalledWith({ id: 1 });
  });
});
