import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { UserRole } from './enums/user-role.enum.js';
import { CreateUserDto } from './dto/user.dto.js';
import { CreateManagedAccountDto } from './dto/create-managed-account.dto.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';
import { UpdateSelfAccountDto } from './dto/update-self-account.dto.js';
import { FindAccountsQueryDto } from './dto/find-accounts-query.dto.js';
import { UsersService } from './users.service.js';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    register(dto: CreateUserDto): Promise<{
        id: number;
        username: string;
        email: string | null;
        name: string | null;
        role: UserRole;
    }>;
    findAllAccounts(query: FindAccountsQueryDto): Promise<{
        id: number;
        username: string;
        email: string | null;
        name: string | null;
        role: UserRole;
    }[]>;
    createAccount(dto: CreateManagedAccountDto): Promise<{
        id: number;
        username: string;
        email: string | null;
        name: string | null;
        role: UserRole;
    }>;
    updateAccount(id: number, dto: UpdateAccountDto): Promise<{
        id: number;
        username: string;
        email: string | null;
        name: string | null;
        role: UserRole;
    }>;
    removeAccount(id: number, user: AuthenticatedUser): Promise<void>;
    getOwnProfile(user: AuthenticatedUser): Promise<{
        id: number;
        username: string;
        email: string | null;
        name: string | null;
        role: UserRole;
    }>;
    updateOwnCustomer(user: AuthenticatedUser, dto: UpdateSelfAccountDto): Promise<{
        id: number;
        username: string;
        email: string | null;
        name: string | null;
        role: UserRole;
    }>;
    removeOwnCustomer(user: AuthenticatedUser): Promise<void>;
    updateOwnStaff(user: AuthenticatedUser, dto: UpdateSelfAccountDto): Promise<{
        id: number;
        username: string;
        email: string | null;
        name: string | null;
        role: UserRole;
    }>;
    removeOwnStaff(user: AuthenticatedUser): Promise<void>;
}
