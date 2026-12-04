import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from '../database/entities/user.entity.js';
import { UserRole } from './enums/user-role.enum.js';
import type { CreateUserDto } from './dto/user.dto.js';
import type { CreateManagedAccountDto } from './dto/create-managed-account.dto.js';
import type { UpdateAccountDto } from './dto/update-account.dto.js';
import type { UpdateSelfAccountDto } from './dto/update-self-account.dto.js';

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async onModuleInit(): Promise<void> {
    const username = process.env.ADMIN_USERNAME?.trim();
    const password = process.env.ADMIN_PASSWORD;

    if (!username || !password) {
      return;
    }

    if (await this.findByUsername(username)) {
      return;
    }

    const passwordHash = await this.passwordHasher.hash(password);

    await this.usersRepository.save(
      this.usersRepository.create({
        username,
        passwordHash,
        role: UserRole.ADMIN,
      }),
    );
  }

  async findByUsername(username: string): Promise<User | undefined> {
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.username = :username', { username: username.trim() })
      .getOne();

    return user ?? undefined;
  }

  async findById(
    id: number,
  ): Promise<Pick<User, 'id' | 'username' | 'role'> | undefined> {
    const user = await this.usersRepository.findOneBy({ id });

    if (!user) {
      return undefined;
    }

    return {
      id: user.id,
      username: user.username,
      role: user.role,
    };
  }

  async register(dto: CreateUserDto) {
    return this.createAccount(dto, UserRole.CUSTOMER);
  }

  async findAllAccounts(role?: UserRole) {
    const accounts = await this.usersRepository.find({
      ...(role === undefined ? {} : { where: { role } }),
      order:
        role === undefined
          ? { id: 'ASC' }
          : { role: 'ASC', username: 'ASC' },
    });

    return accounts.map(toPublicUser);
  }

  async createManagedAccount(dto: CreateManagedAccountDto) {
    return this.createAccount(dto, dto.role);
  }

  async findOwnAccount(id: number) {
    const account = await this.usersRepository.findOneBy({ id });
    if (!account) {
      throw new NotFoundException('Your account could not be found');
    }

    return toPublicUser(account);
  }

  async updateAccount(id: number, dto: UpdateAccountDto) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('At least one field is required');
    }

    const updatedRole = dto.role;
    if (updatedRole === undefined) {
      const account = await this.usersRepository.findOneBy({ id });
      if (!account) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      return this.updateUser(account, dto);
    }

    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(User);
      const admins = await this.lockAdminAccounts(repository);
      const account = await repository.findOneBy({ id });
      if (!account) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      if (account.role === UserRole.ADMIN && updatedRole !== UserRole.ADMIN) {
        if (admins.length <= 1) {
          throw new ConflictException(
            'The last admin account cannot be changed to another role',
          );
        }
      }

      account.role = updatedRole;
      return this.updateUser(account, dto, repository);
    });
  }

  async updateOwnAccount(
    id: number,
    role: UserRole.CUSTOMER | UserRole.STAFF,
    dto: UpdateSelfAccountDto,
  ) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('At least one field is required');
    }

    const account = await this.usersRepository.findOneBy({ id, role });
    if (!account) {
      throw new NotFoundException('Your account could not be found');
    }

    return this.updateUser(account, dto);
  }

  async removeOwnAccount(
    id: number,
    role: UserRole.CUSTOMER | UserRole.STAFF,
  ): Promise<void> {
    const account = await this.usersRepository.findOneBy({ id, role });
    if (!account) {
      throw new NotFoundException('Your account could not be found');
    }

    await this.usersRepository.remove(account);
  }

  async removeAccount(id: number, actorId: number): Promise<void> {
    if (id === actorId) {
      throw new ForbiddenException('You cannot delete your own account');
    }

    await this.dataSource.transaction(async (manager) => {
      const usersRepository = manager.getRepository(User);
      const admins = await this.lockAdminAccounts(usersRepository);
      const account = await usersRepository.findOneBy({ id });
      if (!account) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      if (account.role === UserRole.ADMIN) {
        if (admins.length <= 1) {
          throw new ConflictException(
            'The last admin account cannot be deleted',
          );
        }
      }

      await usersRepository.remove(account);
    });
  }

  private lockAdminAccounts(repository: Repository<User>) {
    return repository
      .createQueryBuilder('user')
      .where('user.role = :role', { role: UserRole.ADMIN })
      .setLock('pessimistic_write')
      .getMany();
  }

  private async updateUser(
    user: User,
    dto: UpdateAccountDto | UpdateSelfAccountDto,
    repository: Repository<User> = this.usersRepository,
  ) {
    const username = dto.username?.trim();
    const email = dto.email?.trim().toLowerCase();
    if (
      username !== undefined &&
      username !== user.username &&
      (await repository.existsBy({ username }))
    ) {
      throw new ConflictException('Username already exists');
    }
    if (
      email !== undefined &&
      email !== user.email &&
      (await repository.existsBy({ email }))
    ) {
      throw new ConflictException('Email already exists');
    }

    if (username !== undefined) {
      user.username = username;
    }
    if (email !== undefined) {
      user.email = email;
    }
    if (dto.name !== undefined) {
      user.name = dto.name.trim();
    }
    if (dto.password !== undefined) {
      user.passwordHash = await this.passwordHasher.hash(dto.password);
    }
    if ('role' in dto && dto.role !== undefined) {
      user.role = dto.role;
    }

    return toPublicUser(await repository.save(user));
  }

  private async createAccount(dto: CreateUserDto, role: UserRole) {
    const username = dto.username.trim();
    const email = dto.email.trim().toLowerCase();
    if (await this.usersRepository.existsBy({ username })) {
      throw new ConflictException('Username already exists');
    }

    if (await this.usersRepository.existsBy({ email })) {
      throw new ConflictException('Email already exists');
    }

    const passwordHash = await this.passwordHasher.hash(dto.password);

    const user = await this.usersRepository.save(
      this.usersRepository.create({
        username,
        email,
        name: dto.name.trim(),
        passwordHash,
        role,
      }),
    );

    return toPublicUser(user);
  }
}

function toPublicUser(user: User) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}
