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
}
