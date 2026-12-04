import { ApiProperty } from '@nestjs/swagger';
import type { BookingStatus } from '../../database/entities/booking.entity.js';

export class BookingCustomerResponseDto {
  @ApiProperty({ example: 7 })
  id: number;

  @ApiProperty({ example: 'demo.customer' })
  username: string;

  @ApiProperty({ nullable: true, example: 'Jordan Customer' })
  name: string | null;
}

export class BookingRoomResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Cedar Meeting Room' })
  name: string;

  @ApiProperty({ example: 8 })
  capacity: number;

  @ApiProperty({ example: '45.00' })
  hourlyRate: string;

  @ApiProperty({ type: [String], example: ['Whiteboard', 'Projector'] })
  amenities: string[];
}

export class BookingResponseDto {
  @ApiProperty({ example: 42 })
  id: number;

  @ApiProperty({ type: BookingCustomerResponseDto })
  customer: BookingCustomerResponseDto;

  @ApiProperty({ type: BookingRoomResponseDto })
  room: BookingRoomResponseDto;

  @ApiProperty({ format: 'date-time', example: '2030-06-15T02:00:00.000Z' })
  startAt: Date;

  @ApiProperty({ format: 'date-time', example: '2030-06-15T04:00:00.000Z' })
  endAt: Date;

  @ApiProperty({ example: 4 })
  guestCount: number;

  @ApiProperty({
    enum: ['PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED'],
    example: 'PENDING',
  })
  status: BookingStatus;

  @ApiProperty({ example: '90.00' })
  subtotal: string;

  @ApiProperty({ example: '9.00' })
  cancellationFee: string;

  @ApiProperty({ nullable: true, example: null })
  cancellationReason: string | null;

  @ApiProperty({ format: 'date-time', example: '2030-06-01T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ format: 'date-time', example: '2030-06-01T10:00:00.000Z' })
  updatedAt: Date;
}
