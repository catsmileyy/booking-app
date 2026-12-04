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
import { BadRequestException, Injectable, NotFoundException, } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Booking, BookingStatus } from '../database/entities/booking.entity.js';
import { Room } from '../database/entities/room.entity.js';
import { RoomSortField, SortDirection, } from './dto/find-rooms-query.dto.js';
const availabilityTimeZone = 'Asia/Bangkok';
const availabilityDateFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: availabilityTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
});
let RoomsService = class RoomsService {
    roomsRepository;
    bookingsRepository;
    constructor(roomsRepository, bookingsRepository) {
        this.roomsRepository = roomsRepository;
        this.bookingsRepository = bookingsRepository;
    }
    async findAll() {
        return this.roomsRepository.find({ order: { id: 'ASC' } });
    }
    async filter(query) {
        return this.queryRooms(query);
    }
    async queryRooms(query) {
        const page = query.page ?? 1;
        const pageSize = query.pageSize ?? 20;
        const queryBuilder = this.roomsRepository.createQueryBuilder('room');
        let hasFilter = false;
        const addFilter = (expression, parameters) => {
            if (hasFilter) {
                queryBuilder.andWhere(expression, parameters);
            }
            else {
                queryBuilder.where(expression, parameters);
                hasFilter = true;
            }
        };
        const search = query.search?.trim();
        if (search) {
            addFilter('(room.name ILIKE :search OR room.description ILIKE :search)', {
                search: `%${search}%`,
            });
        }
        if (query.minCapacity !== undefined) {
            addFilter('room.capacity >= :minCapacity', {
                minCapacity: query.minCapacity,
            });
        }
        if (query.maxCapacity !== undefined) {
            addFilter('room.capacity <= :maxCapacity', {
                maxCapacity: query.maxCapacity,
            });
        }
        if (query.minHourlyRate !== undefined) {
            addFilter('room.hourlyRate >= :minHourlyRate', {
                minHourlyRate: query.minHourlyRate,
            });
        }
        if (query.maxHourlyRate !== undefined) {
            addFilter('room.hourlyRate <= :maxHourlyRate', {
                maxHourlyRate: query.maxHourlyRate,
            });
        }
        const amenity = query.amenity?.trim();
        if (amenity) {
            addFilter('room.amenities @> CAST(:amenity AS jsonb)', {
                amenity: JSON.stringify([amenity]),
            });
        }
        const sortColumns = {
            [RoomSortField.NAME]: 'room.name',
            [RoomSortField.CAPACITY]: 'room.capacity',
            [RoomSortField.HOURLY_RATE]: 'room.hourlyRate',
            [RoomSortField.CREATED_AT]: 'room.createdAt',
        };
        const sortBy = query.sortBy ?? RoomSortField.NAME;
        const sortOrder = query.sortOrder ?? SortDirection.ASC;
        const [rooms, total] = await queryBuilder
            .orderBy(sortColumns[sortBy], sortOrder)
            .skip((page - 1) * pageSize)
            .take(pageSize)
            .getManyAndCount();
        return {
            data: rooms,
            page,
            pageSize,
            total,
            totalPages: Math.ceil(total / pageSize),
        };
    }
    async create(data) {
        const room = this.roomsRepository.create({
            name: data.name,
            description: data.description,
            capacity: data.capacity,
            hourlyRate: formatHourlyRate(data.hourlyRate),
            amenities: data.amenities,
        });
        return this.roomsRepository.save(room);
    }
    async findById(id) {
        const room = await this.roomsRepository.findOneBy({ id });
        if (!room) {
            throw new NotFoundException(`Room with ID ${id} not found`);
        }
        return room;
    }
    async update(id, data) {
        if (Object.keys(data).length === 0) {
            throw new BadRequestException('At least one field is required');
        }
        const room = await this.findById(id);
        if (data.name !== undefined) {
            room.name = data.name;
        }
        if (data.description !== undefined) {
            room.description = data.description;
        }
        if (data.capacity !== undefined) {
            room.capacity = data.capacity;
        }
        if (data.hourlyRate !== undefined) {
            room.hourlyRate = formatHourlyRate(data.hourlyRate);
        }
        if (data.amenities !== undefined) {
            room.amenities = data.amenities;
        }
        return this.roomsRepository.save(room);
    }
    async remove(id) {
        const room = await this.findById(id);
        await this.roomsRepository.remove(room);
    }
    async findUnavailableIntervals(roomId, date) {
        await this.findById(roomId);
        const { startAt: dayStart, endAt: dayEnd } = getBangkokDateRange(date);
        const intervals = await this.bookingsRepository
            .createQueryBuilder('booking')
            .innerJoin('booking.room', 'room')
            .select('GREATEST(booking.startAt, :dayStart)', 'startAt')
            .addSelect('LEAST(booking.endAt, :dayEnd)', 'endAt')
            .where('room.id = :roomId', { roomId })
            .andWhere('booking.status IN (:...statuses)', {
            statuses: [BookingStatus.PENDING, BookingStatus.CONFIRMED],
        })
            .andWhere('booking.startAt < :dayEnd', { dayEnd })
            .andWhere('booking.endAt > :dayStart', { dayStart })
            .orderBy('booking.startAt', 'ASC')
            .getRawMany();
        return intervals.map(({ startAt, endAt }) => ({
            startAt: startAt.toISOString(),
            endAt: endAt.toISOString(),
        }));
    }
};
RoomsService = __decorate([
    Injectable(),
    __param(0, InjectRepository(Room)),
    __param(1, InjectRepository(Booking)),
    __metadata("design:paramtypes", [Repository,
        Repository])
], RoomsService);
export { RoomsService };
function formatHourlyRate(hourlyRate) {
    return hourlyRate.toFixed(2);
}
function getBangkokDateRange(date) {
    const startAt = getBangkokMidnight(date);
    return {
        startAt,
        endAt: new Date(startAt.getTime() + 24 * 60 * 60 * 1000),
    };
}
function getBangkokMidnight(date) {
    const [year, month, day] = date.split('-').map(Number);
    const targetUtc = Date.UTC(year, month - 1, day);
    let timestamp = targetUtc;
    for (let attempt = 0; attempt < 2; attempt += 1) {
        const parts = new Map(availabilityDateFormatter
            .formatToParts(new Date(timestamp))
            .map(({ type, value }) => [type, value]));
        const value = (type) => {
            const part = parts.get(type);
            if (part === undefined) {
                throw new Error(`Could not determine Bangkok date ${type}.`);
            }
            return part;
        };
        const localAsUtc = Date.UTC(Number(value('year')), Number(value('month')) - 1, Number(value('day')), Number(value('hour')), Number(value('minute')), Number(value('second')));
        timestamp += targetUtc - localAsUtc;
    }
    return new Date(timestamp);
}
//# sourceMappingURL=rooms.service.js.map