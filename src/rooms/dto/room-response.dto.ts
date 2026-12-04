import { ApiProperty } from '@nestjs/swagger';

export class RoomResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Cedar Meeting Room' })
  name: string;

  @ApiProperty({ example: 'A quiet room for meetings and workshops.' })
  description: string;

  @ApiProperty({ example: 8 })
  capacity: number;

  @ApiProperty({ type: [String], example: ['Whiteboard', 'Projector'] })
  amenities: string[];

  @ApiProperty({ example: '45.00' })
  hourlyRate: string;

  @ApiProperty({ format: 'date-time', example: '2030-06-01T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ format: 'date-time', example: '2030-06-01T10:00:00.000Z' })
  updatedAt: Date;
}

export class RoomListResponseDto {
  @ApiProperty({ type: [RoomResponseDto] })
  data: RoomResponseDto[];

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  pageSize: number;

  @ApiProperty({ example: 3 })
  total: number;

  @ApiProperty({ example: 1 })
  totalPages: number;
}

export class RoomAvailabilityIntervalDto {
  @ApiProperty({
    format: 'date-time',
    example: '2030-06-15T02:00:00.000Z',
  })
  startAt: string;

  @ApiProperty({
    format: 'date-time',
    example: '2030-06-15T04:00:00.000Z',
  })
  endAt: string;
}
