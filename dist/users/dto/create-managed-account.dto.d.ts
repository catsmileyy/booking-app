import { UserRole } from '../enums/user-role.enum.js';
import { CreateUserDto } from './user.dto.js';
export declare class CreateManagedAccountDto extends CreateUserDto {
    role: UserRole;
}
