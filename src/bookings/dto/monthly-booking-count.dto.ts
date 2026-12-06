import { ApiProperty } from '@nestjs/swagger';

export class MonthlyBookingCountDto {
  @ApiProperty({
    description: 'Booking start month in Asia/Bangkok time.',
    example: '2030-06',
    pattern: '^\\d{4}-\\d{2}$',
  })
  month: string;

  @ApiProperty({ minimum: 0, example: 18 })
  count: number;

  @ApiProperty({
    description:
      'Booking revenue grouped by start month. Confirmed and completed bookings use their subtotal; cancelled bookings use their cancellation fee. Amounts are decimal strings.',
    example: '1250.00',
    pattern: '^\\d+\\.\\d{2}$',
  })
  revenue: string;
}
