import { PasswordHasher } from '@nestjs/authentication';
import { DataSource, type Repository } from 'typeorm';
import { createDatabaseOptions } from './database-options.js';
import { Room } from './entities/room.entity.js';
import { User } from './entities/user.entity.js';
import { UserRole } from '../users/enums/user-role.enum.js';

const demoUsers = [
  {
    username: 'demo.customer',
    name: 'Demo Customer',
    role: UserRole.CUSTOMER,
  },
  {
    username: 'demo.staff',
    name: 'Demo Staff',
    role: UserRole.STAFF,
  },
  {
    username: 'demo.admin',
    name: 'Demo Admin',
    role: UserRole.ADMIN,
  },
] as const;

const demoRooms = [
  {
    name: 'Cedar Meeting Room',
    description:
      'A bright meeting room for small teams, presentations, and video calls.',
    capacity: 8,
    hourlyRate: '35.00',
    amenities: ['4K display', 'Whiteboard', 'Video conferencing'],
  },
  {
    name: 'Maple Conference Suite',
    description:
      'A spacious conference suite for workshops and larger group meetings.',
    capacity: 16,
    hourlyRate: '60.00',
    amenities: ['Projector', 'Whiteboard', 'Conference phone', 'Coffee station'],
  },
  {
    name: 'Focus Workroom',
    description:
      'A quiet private room for focused work, interviews, or one-on-one meetings.',
    capacity: 4,
    hourlyRate: '22.50',
    amenities: ['Monitor', 'Power outlets', 'Soundproofing'],
  },
] satisfies Array<
  Omit<
    Room,
    'id' | 'createdAt' | 'updatedAt'
  >
>;

async function seedDemoData(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be set to seed the database.');
  }

  const demoPassword = process.env.DEMO_PASSWORD;
  if (!demoPassword || !isStrongPassword(demoPassword)) {
    throw new Error(
      'Set DEMO_PASSWORD to at least 8 characters with uppercase, lowercase, a number, and a special character.',
    );
  }

  const dataSource = new DataSource(createDatabaseOptions(databaseUrl));
  await dataSource.initialize();

  try {
    await dataSource.transaction(async (manager) => {
      const usersRepository = manager.getRepository(User);
      const roomsRepository = manager.getRepository(Room);
      const passwordHasher = new PasswordHasher();

      for (const definition of demoUsers) {
        await ensureDemoUser(
          usersRepository,
          passwordHasher,
          definition,
          demoPassword,
        );
      }

      for (const definition of demoRooms) {
        await ensureDemoRoom(roomsRepository, definition);
      }
    });
  } finally {
    await dataSource.destroy();
  }

  console.info('Demo users, rooms, and amenities are ready.');
}

async function ensureDemoUser(
  repository: Repository<User>,
  passwordHasher: PasswordHasher,
  definition: (typeof demoUsers)[number],
  password: string,
): Promise<User> {
  const existingUser = await repository.findOneBy({
    username: definition.username,
  });

  if (existingUser) {
    if (existingUser.role !== definition.role) {
      throw new Error(
        `Existing user "${definition.username}" has a different role; refusing to modify it.`,
      );
    }

    existingUser.name = definition.name;
    existingUser.passwordHash = await passwordHasher.hash(password);
    return repository.save(existingUser);
  }

  return repository.save(
    repository.create({
      username: definition.username,
      name: definition.name,
      role: definition.role,
      passwordHash: await passwordHasher.hash(password),
    }),
  );
}

async function ensureDemoRoom(
  repository: Repository<Room>,
  definition: (typeof demoRooms)[number],
): Promise<Room> {
  const existingRoom = await repository.findOneBy({
    name: definition.name,
  });

  if (existingRoom) {
    return existingRoom;
  }

  return repository.save(repository.create(definition));
}

function isStrongPassword(password: string): boolean {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(
    password,
  );
}

await seedDemoData();
