import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { UserRole } from '../enums/user-role.enum.js';

export class FindAccountsQueryDto {
  @ApiPropertyOptional({
    enum: UserRole,
    description: 'Filter accounts by role.',
    example: UserRole.CUSTOMER,
  })
  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}
