import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export enum RoomSortField {
  NAME = 'name',
  CAPACITY = 'capacity',
  HOURLY_RATE = 'hourlyRate',
  CREATED_AT = 'createdAt',
}

export enum SortDirection {
  ASC = 'ASC',
  DESC = 'DESC',
}

export class FindRoomsQueryDto {
  @ApiPropertyOptional({ maxLength: 100, example: 'Cedar' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ minimum: 1, example: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  minCapacity?: number;

  @ApiPropertyOptional({ minimum: 1, example: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxCapacity?: number;

  @ApiPropertyOptional({ minimum: 0, example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  minHourlyRate?: number;

  @ApiPropertyOptional({ minimum: 0, example: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  maxHourlyRate?: number;

  @ApiPropertyOptional({ maxLength: 100, example: 'Whiteboard' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  amenity?: string;

  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;

  @ApiPropertyOptional({ enum: RoomSortField, default: RoomSortField.NAME })
  @IsOptional()
  @IsEnum(RoomSortField)
  sortBy = RoomSortField.NAME;

  @ApiPropertyOptional({ enum: SortDirection, default: SortDirection.ASC })
  @IsOptional()
  @IsEnum(SortDirection)
  sortOrder = SortDirection.ASC;
}
