import { ApiProperty } from '@nestjs/swagger';

export class ReviewResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  serviceId: number;

  @ApiProperty({ example: 7 })
  authorId: number;

  @ApiProperty({ example: 'Jordan Customer' })
  authorName: string;

  @ApiProperty({ minimum: 1, maximum: 5, example: 5 })
  rating: number;

  @ApiProperty({ example: 'The room was clean and comfortable.' })
  comment: string;
}
