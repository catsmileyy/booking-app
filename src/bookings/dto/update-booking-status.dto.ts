import { IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { BookingStatus } from '../../database/entities/booking.entity.js';

const staffBookingDecisions = [
  BookingStatus.CONFIRMED,
  BookingStatus.REJECTED,
] as const;

export class UpdateBookingStatusDto {
  @ApiProperty({
    enum: staffBookingDecisions,
    example: BookingStatus.CONFIRMED,
  })
  @IsIn(staffBookingDecisions)
  status: (typeof staffBookingDecisions)[number];
}
