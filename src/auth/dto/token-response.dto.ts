import { ApiProperty } from '@nestjs/swagger';

export class TokenResponseDto {
  @ApiProperty({
    description: 'JWT access token. Send as Authorization: Bearer <token>.',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example.signature',
  })
  accessToken: string;

  @ApiProperty({
    description: 'Access-token lifetime in seconds.',
    example: 900,
  })
  expiresIn: number;
}
