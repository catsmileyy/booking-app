import { IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'demo.customer' })
  @IsString()
  @Matches(/\S/, { message: 'Username must not be empty' })
  username: string;

  @ApiProperty({ format: 'password', example: 'StrongPassword1!' })
  @IsString()
  @Matches(/\S/, { message: 'Password must not be empty' })
  password: string;
}
