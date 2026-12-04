import { ApiProperty } from '@nestjs/swagger';
import { BookingStatus } from '../../database/entities/booking.entity.js';

export class BookingStatusCountDto {
  @ApiProperty({ enum: BookingStatus, example: BookingStatus.CONFIRMED })
  status: BookingStatus;

  @ApiProperty({ minimum: 0, example: 12 })
  count: number;
}
