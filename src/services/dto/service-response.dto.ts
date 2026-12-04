import { ApiProperty } from '@nestjs/swagger';

export class ServiceResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Meeting room' })
  name: string;

  @ApiProperty({ example: 8 })
  capacity: number;

  @ApiProperty({ example: 45 })
  price: number;
}
