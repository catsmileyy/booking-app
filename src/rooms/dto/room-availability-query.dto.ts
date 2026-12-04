import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, Matches } from 'class-validator';

export class RoomAvailabilityQueryDto {
  @ApiProperty({
    description: 'Calendar date in Asia/Bangkok time.',
    example: '2030-06-15',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
  })
  @IsDateString({ strict: true, strictSeparator: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date: string;
}
