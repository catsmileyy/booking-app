import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '../users/enums/user-role.enum.js';
import { Roles } from '../authorization/roles.decorator.js';
import { RolesGuard } from '../authorization/roles.guard.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { FindRoomsQueryDto } from './dto/find-rooms-query.dto.js';
import { RoomAvailabilityQueryDto } from './dto/room-availability-query.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
import {
  RoomAvailabilityIntervalDto,
  RoomListResponseDto,
  RoomResponseDto,
} from './dto/room-response.dto.js';
import { RoomsService } from './rooms.service.js';

@ApiTags('Rooms')
@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'List rooms',
    description: 'Returns all rooms in ascending ID order.',
  })
  @ApiOkResponse({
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
  })
  findAll() {
    return this.roomsService.findAll();
  }

  @Get('filter')
  @Public()
  @ApiOperation({
    summary: 'Filter rooms',
    description:
      'Combines search, capacity, hourly-rate, and amenity filters. Matching conditions are combined with AND, except search which matches name or description.',
  })
  @ApiQuery({ type: FindRoomsQueryDto })
  @ApiOkResponse({
    type: RoomListResponseDto,
    description: 'Paginated room results matching the supplied filters.',
  })
  filter(@Query() query: FindRoomsQueryDto) {
    return this.roomsService.filter(query);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Create a room',
    description: 'Available to staff and admins.',
  })
  @ApiCreatedResponse({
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
  })
  create(@Body() body: CreateRoomDto) {
    return this.roomsService.create(body);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Replace a room',
    description: 'Available to staff and admins.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({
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
  })
  replace(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() body: CreateRoomDto,
  ) {
    return this.roomsService.update(id, body);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Update room fields',
    description: 'Available to staff and admins.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({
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
  })
  update(
    @Param('id', new ParseIntPipe()) id: number,
    @Body() body: UpdateRoomDto,
  ) {
    return this.roomsService.update(id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Delete a room',
    description: 'Rooms referenced by booking history cannot be deleted.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiNoContentResponse({ description: 'Room deleted.' })
  remove(@Param('id', new ParseIntPipe()) id: number) {
    return this.roomsService.remove(id);
  }

  @Get(':id/availability')
  @Public()
  @ApiOperation({
    summary: 'Get booked intervals for a room and date',
    description: 'The date is interpreted in Asia/Bangkok time.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiQuery({
    name: 'date',
    type: String,
    required: true,
    example: '2030-06-15',
  })
  @ApiOkResponse({
    type: RoomAvailabilityIntervalDto,
    isArray: true,
    example: [
      {
        startAt: '2030-06-15T02:00:00.000Z',
        endAt: '2030-06-15T04:00:00.000Z',
      },
    ],
  })
  findAvailability(
    @Param('id', new ParseIntPipe()) id: number,
    @Query() query: RoomAvailabilityQueryDto,
  ) {
    return this.roomsService.findUnavailableIntervals(id, query.date);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get room details' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({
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
  })
  findOne(@Param('id', new ParseIntPipe()) id: number) {
    return this.roomsService.findById(id);
  }
}
