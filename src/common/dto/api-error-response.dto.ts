import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiErrorResponseDto {
  @ApiProperty({ example: 409 })
  status: number;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: 'This room is no longer available for the selected time.',
  })
  message: string | string[];

  @ApiPropertyOptional({ example: 'CONFLICT' })
  errorCode?: string;

  @ApiProperty({ format: 'date-time', example: '2030-06-15T02:00:00.000Z' })
  timestamp: string;

  @ApiProperty({ example: '/api/v1/bookings' })
  path: string;
}
