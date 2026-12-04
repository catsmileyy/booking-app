import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../enums/user-role.enum.js';

export class UserResponseDto {
  @ApiProperty({ example: 12 })
  id: number;

  @ApiProperty({ example: 'demo.customer' })
  username: string;

  @ApiProperty({ example: 'customer@example.com' })
  email: string | null;

  @ApiProperty({ nullable: true, example: 'Jordan Customer' })
  name: string | null;

  @ApiProperty({ enum: UserRole, example: UserRole.CUSTOMER })
  role: UserRole;
}
