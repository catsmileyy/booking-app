import { UserRole } from '../enums/user-role.enum.js';
export declare class UserResponseDto {
    id: number;
    username: string;
    email: string | null;
    name: string | null;
    role: UserRole;
}
