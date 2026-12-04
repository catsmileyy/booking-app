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
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Put, Query, UseGuards, } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags, } from '@nestjs/swagger';
import { UserRole } from '../users/enums/user-role.enum.js';
import { Roles } from '../authorization/roles.decorator.js';
import { RolesGuard } from '../authorization/roles.guard.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { FindRoomsQueryDto } from './dto/find-rooms-query.dto.js';
import { RoomAvailabilityQueryDto } from './dto/room-availability-query.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
import { RoomAvailabilityIntervalDto, RoomListResponseDto, RoomResponseDto, } from './dto/room-response.dto.js';
import { RoomsService } from './rooms.service.js';
let RoomsController = class RoomsController {
    roomsService;
    constructor(roomsService) {
        this.roomsService = roomsService;
    }
    findAll() {
        return this.roomsService.findAll();
    }
    filter(query) {
        return this.roomsService.filter(query);
    }
    create(body) {
        return this.roomsService.create(body);
    }
    replace(id, body) {
        return this.roomsService.update(id, body);
    }
    update(id, body) {
        return this.roomsService.update(id, body);
    }
    remove(id) {
        return this.roomsService.remove(id);
    }
    findAvailability(id, query) {
        return this.roomsService.findUnavailableIntervals(id, query.date);
    }
    findOne(id) {
        return this.roomsService.findById(id);
    }
};
__decorate([
    Get(),
    Public(),
    ApiOperation({
        summary: 'List rooms',
        description: 'Returns all rooms in ascending ID order.',
    }),
    ApiOkResponse({
        type: RoomResponseDto,
        isArray: true,
        description: 'All rooms, ordered by ascending ID.',
        example: [
            {
                id: 1,
                name: 'Cedar Meeting Room',
                description: 'A quiet room for meetings and workshops.',
                capacity: 8,
                amenities: ['Whiteboard', 'Projector'],
                hourlyRate: '45.00',
                createdAt: '2030-06-01T10:00:00.000Z',
                updatedAt: '2030-06-01T10:00:00.000Z',
            },
        ],
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "findAll", null);
__decorate([
    Get('filter'),
    Public(),
    ApiOperation({
        summary: 'Filter rooms',
        description: 'Combines search, capacity, hourly-rate, and amenity filters. Matching conditions are combined with AND, except search which matches name or description.',
    }),
    ApiQuery({ type: FindRoomsQueryDto }),
    ApiOkResponse({
        type: RoomListResponseDto,
        description: 'Paginated room results matching the supplied filters.',
    }),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [FindRoomsQueryDto]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "filter", null);
__decorate([
    Post(),
    UseGuards(RolesGuard),
    Roles(UserRole.STAFF, UserRole.ADMIN),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Create a room',
        description: 'Available to staff and admins.',
    }),
    ApiCreatedResponse({
        type: RoomResponseDto,
        example: {
            id: 1,
            name: 'Cedar Meeting Room',
            description: 'A quiet room for meetings and workshops.',
            capacity: 8,
            amenities: ['Whiteboard', 'Projector'],
            hourlyRate: '45.00',
            createdAt: '2030-06-01T10:00:00.000Z',
            updatedAt: '2030-06-01T10:00:00.000Z',
        },
    }),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateRoomDto]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "create", null);
__decorate([
    Put(':id'),
    UseGuards(RolesGuard),
    Roles(UserRole.STAFF, UserRole.ADMIN),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Replace a room',
        description: 'Available to staff and admins.',
    }),
    ApiParam({ name: 'id', type: Number, example: 1 }),
    ApiOkResponse({
        type: RoomResponseDto,
        example: {
            id: 1,
            name: 'Cedar Meeting Room',
            description: 'A quiet room for meetings and workshops.',
            capacity: 8,
            amenities: ['Whiteboard', 'Projector'],
            hourlyRate: '45.00',
            createdAt: '2030-06-01T10:00:00.000Z',
            updatedAt: '2030-06-01T10:00:00.000Z',
        },
    }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, CreateRoomDto]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "replace", null);
__decorate([
    Patch(':id'),
    UseGuards(RolesGuard),
    Roles(UserRole.STAFF, UserRole.ADMIN),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Update room fields',
        description: 'Available to staff and admins.',
    }),
    ApiParam({ name: 'id', type: Number, example: 1 }),
    ApiOkResponse({
        type: RoomResponseDto,
        example: {
            id: 1,
            name: 'Cedar Meeting Room',
            description: 'A quiet room for meetings and workshops.',
            capacity: 8,
            amenities: ['Whiteboard', 'Projector'],
            hourlyRate: '45.00',
            createdAt: '2030-06-01T10:00:00.000Z',
            updatedAt: '2030-06-01T10:00:00.000Z',
        },
    }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdateRoomDto]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "update", null);
__decorate([
    Delete(':id'),
    HttpCode(HttpStatus.NO_CONTENT),
    UseGuards(RolesGuard),
    Roles(UserRole.STAFF, UserRole.ADMIN),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Delete a room',
        description: 'Rooms referenced by booking history cannot be deleted.',
    }),
    ApiParam({ name: 'id', type: Number, example: 1 }),
    ApiNoContentResponse({ description: 'Room deleted.' }),
    __param(0, Param('id', new ParseIntPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "remove", null);
__decorate([
    Get(':id/availability'),
    Public(),
    ApiOperation({
        summary: 'Get booked intervals for a room and date',
        description: 'The date is interpreted in Asia/Bangkok time.',
    }),
    ApiParam({ name: 'id', type: Number, example: 1 }),
    ApiQuery({
        name: 'date',
        type: String,
        required: true,
        example: '2030-06-15',
    }),
    ApiOkResponse({
        type: RoomAvailabilityIntervalDto,
        isArray: true,
        example: [
            {
                startAt: '2030-06-15T02:00:00.000Z',
                endAt: '2030-06-15T04:00:00.000Z',
            },
        ],
    }),
    __param(0, Param('id', new ParseIntPipe())),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, RoomAvailabilityQueryDto]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "findAvailability", null);
__decorate([
    Get(':id'),
    Public(),
    ApiOperation({ summary: 'Get room details' }),
    ApiParam({ name: 'id', type: Number, example: 1 }),
    ApiOkResponse({
        type: RoomResponseDto,
        example: {
            id: 1,
            name: 'Cedar Meeting Room',
            description: 'A quiet room for meetings and workshops.',
            capacity: 8,
            amenities: ['Whiteboard', 'Projector'],
            hourlyRate: '45.00',
            createdAt: '2030-06-01T10:00:00.000Z',
            updatedAt: '2030-06-01T10:00:00.000Z',
        },
    }),
    __param(0, Param('id', new ParseIntPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], RoomsController.prototype, "findOne", null);
RoomsController = __decorate([
    ApiTags('Rooms'),
    Controller('rooms'),
    __metadata("design:paramtypes", [RoomsService])
], RoomsController);
export { RoomsController };
//# sourceMappingURL=rooms.controller.js.map