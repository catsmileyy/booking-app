import { UserRole } from '../../users/enums/user-role.enum.js';
export declare class User {
    id: number;
    username: string;
    email: string | null;
    name: string | null;
    passwordHash: string;
    role: UserRole;
    createdAt: Date;
    updatedAt: Date;
}
