import { jest } from '@jest/globals';
import {
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { User } from '../database/entities/user.entity.js';
import { UserRole } from './enums/user-role.enum.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  let usersRepository: {
    existsBy: ReturnType<typeof jest.fn>;
    find: ReturnType<typeof jest.fn>;
    findOneBy: ReturnType<typeof jest.fn>;
    create: ReturnType<typeof jest.fn>;
    save: ReturnType<typeof jest.fn>;
    remove: ReturnType<typeof jest.fn>;
    createQueryBuilder: ReturnType<typeof jest.fn>;
  };
  let passwordHasher: { hash: ReturnType<typeof jest.fn> };
  let dataSource: { transaction: ReturnType<typeof jest.fn> };
  let queryBuilder: {
    addSelect: ReturnType<typeof jest.fn>;
    where: ReturnType<typeof jest.fn>;
    setLock: ReturnType<typeof jest.fn>;
    getMany: ReturnType<typeof jest.fn>;
    getOne: ReturnType<typeof jest.fn>;
  };

  beforeEach(async () => {
    queryBuilder = {
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      setLock: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
      getOne: jest.fn(),
    };
    usersRepository = {
      existsBy: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      create: jest.fn((data: Partial<User>) => data),
      save: jest.fn(),
      remove: jest.fn(),
      createQueryBuilder: jest.fn(() => queryBuilder),
    };
    passwordHasher = { hash: jest.fn().mockResolvedValue('hashed-password') };
    dataSource = {
      transaction: jest.fn((callback) =>
        callback({ getRepository: () => usersRepository }),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getDataSourceToken(), useValue: dataSource },
        {
          provide: getRepositoryToken(User),
          useValue: usersRepository,
        },
        { provide: PasswordHasher, useValue: passwordHasher },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('stores a normalized email and username with a hashed customer password', async () => {
    usersRepository.existsBy.mockResolvedValue(false);
    usersRepository.save.mockResolvedValue({
      id: 12,
      username: 'customer',
      email: 'customer@example.com',
      name: 'Customer Name',
      role: UserRole.CUSTOMER,
    });

    await expect(
      service.register({
        username: ' customer ',
        email: ' Customer@Example.com ',
        name: ' Customer Name ',
        password: 'Password1!',
      }),
    ).resolves.toEqual({
      id: 12,
      username: 'customer',
      email: 'customer@example.com',
      name: 'Customer Name',
      role: UserRole.CUSTOMER,
    });

    expect(usersRepository.create).toHaveBeenCalledWith({
      username: 'customer',
      email: 'customer@example.com',
      name: 'Customer Name',
      passwordHash: 'hashed-password',
      role: UserRole.CUSTOMER,
    });
    expect(passwordHasher.hash).toHaveBeenCalledWith('Password1!');
  });

  it('rejects a username that already exists without hashing the password', async () => {
    usersRepository.existsBy.mockResolvedValue(true);

    await expect(
      service.register({
        username: 'customer',
        email: 'customer@example.com',
        name: 'Customer Name',
        password: 'Password1!',
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(usersRepository.save).not.toHaveBeenCalled();
  });

  it('rejects a duplicate email without hashing the password', async () => {
    usersRepository.existsBy
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    await expect(
      service.register({
        username: 'another-customer',
        email: 'customer@example.com',
        name: 'Another Customer',
        password: 'Password1!',
      }),
    ).rejects.toThrow('Email already exists');

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(usersRepository.save).not.toHaveBeenCalled();
  });

  it('creates staff accounts through managed account creation', async () => {
    usersRepository.existsBy.mockResolvedValue(false);
    usersRepository.save.mockResolvedValue({
      id: 15,
      username: 'operator',
      email: 'operator@example.com',
      name: 'Casey Staff',
      role: UserRole.STAFF,
    });

    await expect(
      service.createManagedAccount({
        username: 'operator',
        email: 'operator@example.com',
        name: 'Casey Staff',
        password: 'Password1!',
        role: UserRole.STAFF,
      }),
    ).resolves.toMatchObject({ role: UserRole.STAFF, name: 'Casey Staff' });
    expect(usersRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Casey Staff' }),
    );
  });

  it('lists all account roles without exposing password hashes', async () => {
    usersRepository.find.mockResolvedValue([
      {
        id: 21,
        username: 'admin',
        email: 'admin@example.com',
        name: 'Admin Name',
        role: UserRole.ADMIN,
        passwordHash: 'secret-hash',
      },
    ]);

    await expect(service.findAllAccounts()).resolves.toEqual([
      {
        id: 21,
        username: 'admin',
        email: 'admin@example.com',
        name: 'Admin Name',
        role: UserRole.ADMIN,
      },
    ]);
    expect(usersRepository.find).toHaveBeenCalledWith({
      order: { id: 'ASC' },
    });
  });

  it('filters account lists by role when requested', async () => {
    usersRepository.find.mockResolvedValue([]);

    await service.findAllAccounts(UserRole.CUSTOMER);

    expect(usersRepository.find).toHaveBeenCalledWith({
      where: { role: UserRole.CUSTOMER },
      order: { role: 'ASC', username: 'ASC' },
    });
  });

  it('creates an admin account only through managed account creation', async () => {
    usersRepository.existsBy.mockResolvedValue(false);
    usersRepository.save.mockResolvedValue({
      id: 22,
      username: 'new-admin',
      email: 'new-admin@example.com',
      name: 'New Admin',
      role: UserRole.ADMIN,
    });

    await expect(
      service.createManagedAccount({
        username: 'new-admin',
        email: 'new-admin@example.com',
        name: 'New Admin',
        password: 'Password1!',
        role: UserRole.ADMIN,
      }),
    ).resolves.toMatchObject({ role: UserRole.ADMIN });
  });

  it('updates an account role through the admin management operation', async () => {
    const customer = {
      id: 23,
      username: 'customer',
      email: 'customer@example.com',
      name: 'Customer Name',
      role: UserRole.CUSTOMER,
    } as User;
    usersRepository.findOneBy.mockResolvedValue(customer);
    usersRepository.existsBy.mockResolvedValue(false);
    usersRepository.save.mockImplementation(async (user) => user);

    await expect(
      service.updateAccount(23, { role: UserRole.STAFF }),
    ).resolves.toMatchObject({
      id: 23,
      role: UserRole.STAFF,
    });
  });

  it('prevents demoting the last admin account', async () => {
    const admin = { id: 24, role: UserRole.ADMIN } as User;
    usersRepository.findOneBy.mockResolvedValue(admin);
    queryBuilder.getMany.mockResolvedValue([admin]);

    await expect(
      service.updateAccount(24, { role: UserRole.CUSTOMER }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(usersRepository.save).not.toHaveBeenCalled();
  });

  it('allows demoting an admin when another admin remains', async () => {
    const admin = { id: 25, role: UserRole.ADMIN } as User;
    usersRepository.findOneBy.mockResolvedValue(admin);
    queryBuilder.getMany.mockResolvedValue([
      admin,
      { id: 26, role: UserRole.ADMIN } as User,
    ]);
    usersRepository.save.mockImplementation(async (user) => user);

    await expect(
      service.updateAccount(25, { role: UserRole.STAFF }),
    ).resolves.toMatchObject({ role: UserRole.STAFF });
    expect(queryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
  });

  it('updates only the authenticated customer or staff account', async () => {
    const customer = {
      id: 27,
      username: 'customer',
      email: 'customer@example.com',
      name: 'Customer Name',
      role: UserRole.CUSTOMER,
    } as User;
    usersRepository.findOneBy.mockResolvedValue(customer);
    usersRepository.save.mockImplementation(async (user) => user);

    await expect(
      service.updateOwnAccount(27, UserRole.CUSTOMER, {
        name: 'Updated Name',
      }),
    ).resolves.toMatchObject({
      id: 27,
      name: 'Updated Name',
      role: UserRole.CUSTOMER,
    });
    expect(usersRepository.findOneBy).toHaveBeenCalledWith({
      id: 27,
      role: UserRole.CUSTOMER,
    });
  });

  it('returns the authenticated admin profile without password fields', async () => {
    usersRepository.findOneBy.mockResolvedValue({
      id: 28,
      username: 'admin',
      email: 'admin@example.com',
      name: 'Admin Name',
      role: UserRole.ADMIN,
      passwordHash: 'secret-hash',
    });

    await expect(service.findOwnAccount(28)).resolves.toEqual({
      id: 28,
      username: 'admin',
      email: 'admin@example.com',
      name: 'Admin Name',
      role: UserRole.ADMIN,
    });
    expect(usersRepository.findOneBy).toHaveBeenCalledWith({ id: 28 });
  });

  it('prevents an admin from deleting their own account', async () => {
    await expect(service.removeAccount(24, 24)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('prevents deleting the last admin account', async () => {
    const admin = { id: 25, role: UserRole.ADMIN } as User;
    usersRepository.findOneBy.mockResolvedValue(admin);
    queryBuilder.getMany.mockResolvedValue([admin]);

    await expect(service.removeAccount(25, 99)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(usersRepository.remove).not.toHaveBeenCalled();
  });

  it('deletes an admin account when another admin remains', async () => {
    const admin = { id: 26, role: UserRole.ADMIN } as User;
    usersRepository.findOneBy.mockResolvedValue(admin);
    queryBuilder.getMany.mockResolvedValue([
      admin,
      { id: 27, role: UserRole.ADMIN } as User,
    ]);

    await expect(service.removeAccount(26, 99)).resolves.toBeUndefined();
    expect(queryBuilder.setLock).toHaveBeenCalledWith('pessimistic_write');
    expect(usersRepository.remove).toHaveBeenCalledWith(admin);
  });

});
