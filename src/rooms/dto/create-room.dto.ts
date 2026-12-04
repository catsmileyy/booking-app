import { Transform, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsNumber,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateRoomDto {
  @ApiProperty({ maxLength: 150, example: 'Cedar Meeting Room' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/\S/)
  @MaxLength(150)
  name: string;

  @ApiProperty({
    maxLength: 5000,
    example: 'A quiet room for meetings and workshops.',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/\S/)
  @MaxLength(5000)
  description: string;

  @ApiProperty({ minimum: 1, example: 8 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  capacity: number;

  @ApiProperty({ minimum: 0, maximum: 9999999999.99, example: 45 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  hourlyRate: number;

  @ApiProperty({
    type: [String],
    maxItems: 30,
    uniqueItems: true,
    example: ['Whiteboard', 'Projector'],
  })
  @Transform(({ value }) =>
    Array.isArray(value)
      ? value.map((amenity) =>
          typeof amenity === 'string' ? amenity.trim() : amenity,
        )
      : value,
  )
  @IsArray()
  @ArrayMaxSize(30)
  @ArrayUnique()
  @IsString({ each: true })
  @Matches(/\S/, { each: true })
  @MaxLength(100, { each: true })
  amenities: string[];
}
