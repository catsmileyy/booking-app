import { IsDateString, IsInt, Matches, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBookingDto {
  @ApiProperty({ minimum: 1, example: 1 })
  @IsInt()
  @Min(1)
  roomId: number;

  @ApiProperty({
    format: 'date-time',
    description:
      'ISO 8601 timestamp including a timezone offset. The booking must fit within 08:00-22:00 Asia/Bangkok time on one calendar day.',
    example: '2030-06-15T09:00:00+07:00',
  })
  @IsDateString({ strict: true, strictSeparator: true })
  @Matches(/(?:Z|[+-]\d{2}:\d{2})$/, {
    message: 'startAt must include a timezone offset',
  })
  startAt: string;

  @ApiProperty({ minimum: 1, maximum: 8, example: 2 })
  @IsInt()
  @Min(1)
  @Max(8)
  durationHours: number;

  @ApiProperty({ minimum: 1, example: 4 })
  @IsInt()
  @Min(1)
  guestCount: number;
}
