import { Repository } from 'typeorm';
import { Booking } from '../database/entities/booking.entity.js';
import { Room } from '../database/entities/room.entity.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { FindRoomsQueryDto } from './dto/find-rooms-query.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
export declare class RoomsService {
    private readonly roomsRepository;
    private readonly bookingsRepository;
    constructor(roomsRepository: Repository<Room>, bookingsRepository: Repository<Booking>);
    findAll(): Promise<Room[]>;
    filter(query: FindRoomsQueryDto): Promise<{
        data: Room[];
        page: number;
        pageSize: number;
        total: number;
        totalPages: number;
    }>;
    private queryRooms;
    create(data: CreateRoomDto): Promise<Room>;
    findById(id: number): Promise<Room>;
    update(id: number, data: UpdateRoomDto): Promise<Room>;
    remove(id: number): Promise<void>;
    findUnavailableIntervals(roomId: number, date: string): Promise<Array<{
        startAt: string;
        endAt: string;
    }>>;
}
