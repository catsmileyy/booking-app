import { OnModuleInit } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { DataSource, Repository } from 'typeorm';
import { User } from '../database/entities/user.entity.js';
import { UserRole } from './enums/user-role.enum.js';
import type { CreateUserDto } from './dto/user.dto.js';
import type { CreateManagedAccountDto } from './dto/create-managed-account.dto.js';
import type { UpdateAccountDto } from './dto/update-account.dto.js';
import type { UpdateSelfAccountDto } from './dto/update-self-account.dto.js';
export declare class UsersService implements OnModuleInit {
    private readonly dataSource;
    private readonly usersRepository;
    private readonly passwordHasher;
    constructor(dataSource: DataSource, usersRepository: Repository<User>, passwordHasher: PasswordHasher);
    onModuleInit(): Promise<void>;
    findByUsername(username: string): Promise<User | undefined>;
    findById(id: number): Promise<Pick<User, 'id' | 'username' | 'role'> | undefined>;
    register(dto: CreateUserDto): Promise<{
        id: number;
        username: string;
        email: string | null;
        name: string | null;
        role: UserRole;
    }>;
    findAllAccounts(role?: UserRole): Promise<{
        id: number;
        username: string;
        email: string | null;
        name: string | null;
        role: UserRole;
    }[]>;
    createManagedAccount(dto: CreateManagedAccountDto): Promise<{
        id: number;
        username: string;
        email: string | null;
        name: string | null;
        role: UserRole;
    }>;
    findOwnAccount(id: number): Promise<{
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
    updateOwnAccount(id: number, role: UserRole.CUSTOMER | UserRole.STAFF, dto: UpdateSelfAccountDto): Promise<{
        id: number;
        username: string;
        email: string | null;
        name: string | null;
        role: UserRole;
    }>;
    removeOwnAccount(id: number, role: UserRole.CUSTOMER | UserRole.STAFF): Promise<void>;
    removeAccount(id: number, actorId: number): Promise<void>;
    private lockAdminAccounts;
    private updateUser;
    private createAccount;
}
