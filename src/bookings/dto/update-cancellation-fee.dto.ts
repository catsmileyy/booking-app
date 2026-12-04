import { IsNumber, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateCancellationFeeDto {
  @ApiProperty({ minimum: 0, maximum: 999999999999.99, example: 0 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  cancellationFee: number;
}
