import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateReviewDto {
  @ApiProperty({ example: 'Jordan Customer' })
  @IsString()
  @IsNotEmpty()
  authorName: string;

  @ApiProperty({ minimum: 1, maximum: 5, example: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiProperty({ example: 'The room was clean and comfortable.' })
  @IsString()
  @IsNotEmpty()
  comment: string;
}
