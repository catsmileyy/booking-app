import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ maxLength: 255, example: 'customer@example.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(255)
  email: string;

  @ApiProperty({ maxLength: 150, example: 'Jordan Customer' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/\S/, { message: 'Name must not be empty' })
  @MaxLength(150)
  name: string;

  @ApiProperty({ maxLength: 100, example: 'demo.customer' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/\S/, { message: 'Username must not be empty' })
  @MaxLength(100)
  username: string;

  @ApiProperty({
    minLength: 8,
    description:
      'Must contain uppercase and lowercase letters, a number, and a special character.',
    example: 'StrongPassword1!',
    format: 'password',
  })
  @IsString()
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    {
      message:
        'Password must contain 8 characters, uppercase, lowercase, number, and special character',
    },
  )
  password: string;
}
