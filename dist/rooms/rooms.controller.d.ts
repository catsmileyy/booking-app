import { CreateRoomDto } from './dto/create-room.dto.js';
import { FindRoomsQueryDto } from './dto/find-rooms-query.dto.js';
import { RoomAvailabilityQueryDto } from './dto/room-availability-query.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
import { RoomsService } from './rooms.service.js';
export declare class RoomsController {
    private readonly roomsService;
    constructor(roomsService: RoomsService);
    findAll(): Promise<import("../database/entities/room.entity.js").Room[]>;
    filter(query: FindRoomsQueryDto): Promise<{
        data: import("../database/entities/room.entity.js").Room[];
        page: number;
        pageSize: number;
        total: number;
        totalPages: number;
    }>;
    create(body: CreateRoomDto): Promise<import("../database/entities/room.entity.js").Room>;
    replace(id: number, body: CreateRoomDto): Promise<import("../database/entities/room.entity.js").Room>;
    update(id: number, body: UpdateRoomDto): Promise<import("../database/entities/room.entity.js").Room>;
    remove(id: number): Promise<void>;
    findAvailability(id: number, query: RoomAvailabilityQueryDto): Promise<{
        startAt: string;
        endAt: string;
    }[]>;
    findOne(id: number): Promise<import("../database/entities/room.entity.js").Room>;
}
