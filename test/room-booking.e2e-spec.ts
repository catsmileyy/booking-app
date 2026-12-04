import { ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { ApiExceptionFilter } from '../src/common/filters/api-exception.filter.js';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import type { BookingStatus } from '../src/database/entities/booking.entity.js';
import type { UserRole } from '../src/users/enums/user-role.enum.js';

type AuthResponse = {
  accessToken: string;
  expiresIn: number;
};

type AccountResponse = {
  id: number;
  username: string;
  role: UserRole;
};

type RoomResponse = {
  id: number;
  name: string;
  capacity: number;
  hourlyRate: string;
};

type BookingResponse = {
  id: number;
  room: { id: number };
  startAt: string;
  endAt: string;
  guestCount: number;
  status: BookingStatus;
  subtotal: string;
  cancellationFee: string;
};

const password = 'TestPassword42!';
const runId = `${process.pid}-${Date.now()}`;
const usernamePrefix = `e2e-${runId}`;
const roomName = `E2E Room ${runId}`;
const baseUrl = '/api/v1';

let app!: INestApplication<App>;
let dataSource!: DataSource;
let customer: AccountResponse;
let customerToken: string;
let secondCustomerToken: string;
let staffToken: string;
let adminToken: string;
let room: RoomResponse;

function getFutureBangkokDate(daysAhead: number): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = new Map(parts.map(({ type, value }) => [type, value]));
  const year = Number(values.get('year'));
  const month = Number(values.get('month'));
  const day = Number(values.get('day'));
  const target = new Date(Date.UTC(year, month - 1, day + daysAhead));
  return target.toISOString().slice(0, 10);
}

function bangkokStart(date: string, hour: number): string {
  return `${date}T${String(hour).padStart(2, '0')}:00:00+07:00`;
}

async function login(username: string, userPassword: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post(`${baseUrl}/auth/login`)
    .send({ username, password: userPassword })
    .expect(200);
  return (response.body as AuthResponse).accessToken;
}

async function registerCustomer(
  suffix: string,
): Promise<{ account: AccountResponse; token: string }> {
  const username = `${usernamePrefix}-${suffix}`;
  const response = await request(app.getHttpServer())
    .post(`${baseUrl}/users/register`)
    .send({
      username,
      email: `${username}@example.test`,
      name: `E2E ${suffix}`,
      password,
    })
    .expect(201);
  const account = response.body as AccountResponse;
  return { account, token: await login(username, password) };
}

async function createBooking(
  token: string,
  date: string,
  hour: number,
  durationHours = 1,
  guestCount = 2,
): Promise<BookingResponse> {
  const response = await request(app.getHttpServer())
    .post(`${baseUrl}/bookings`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      roomId: room.id,
      startAt: bangkokStart(date, hour),
      durationHours,
      guestCount,
    })
    .expect(201);
  return response.body as BookingResponse;
}

beforeAll(async () => {
  if (!process.env.TEST_DATABASE_URL) {
    throw new Error('TEST_DATABASE_URL is required for backend e2e tests.');
  }

  const { AppModule } = await import('../src/app.module.js');
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = moduleFixture.createNestApplication();
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  await app.init();

  dataSource = app.get(DataSource);
  staffToken = await login('demo.staff', process.env.TEST_DEMO_PASSWORD!);
  adminToken = await login('demo.admin', process.env.TEST_DEMO_PASSWORD!);

  const first = await registerCustomer('primary');
  customer = first.account;
  customerToken = first.token;
  const second = await registerCustomer('secondary');
  secondCustomerToken = second.token;

  const roomResponse = await request(app.getHttpServer())
    .post(`${baseUrl}/rooms`)
    .set('Authorization', `Bearer ${staffToken}`)
    .send({
      name: roomName,
      description: 'Dedicated room for automated integration tests.',
      capacity: 8,
      amenities: ['Whiteboard'],
      hourlyRate: 25,
    })
    .expect(201);
  room = roomResponse.body as RoomResponse;
}, 60_000);

afterAll(async () => {
  if (dataSource?.isInitialized) {
    await dataSource.query(
      `DELETE FROM "bookings"
       WHERE "customer_id" IN (
         SELECT "id" FROM "users" WHERE "username" LIKE $1
       )
       OR "room_id" IN (
         SELECT "id" FROM "rooms" WHERE "name" LIKE $2
       )`,
      [`${usernamePrefix}%`, `${roomName}%`],
    );
    await dataSource.query('DELETE FROM "users" WHERE "username" LIKE $1', [
      `${usernamePrefix}%`,
    ]);
    await dataSource.query('DELETE FROM "rooms" WHERE "name" LIKE $1', [
      `${roomName}%`,
    ]);
  }
  await app?.close();
}, 30_000);

describe('room booking API integration', () => {
  it('runs migrations and seeds demo accounts and rooms in PostgreSQL', async () => {
    const migrations = await dataSource.query(
      `SELECT COUNT(*)::int AS count FROM "migrations"`,
    );
    expect(migrations[0].count).toBeGreaterThan(0);

    await request(app.getHttpServer())
      .get(`${baseUrl}/rooms`)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ name: 'Cedar Meeting Room' }),
            expect.objectContaining({ name: roomName }),
          ]),
        );
      });

    expect(customer.role).toBe('CUSTOMER');
  });

  it('registers and logs in customers, protects endpoints, and enforces roles', async () => {
    await request(app.getHttpServer())
      .post(`${baseUrl}/auth/login`)
      .send({ username: customer.username, password: 'incorrect' })
      .expect(401);

    await request(app.getHttpServer())
      .get(`${baseUrl}/bookings`)
      .expect(401);

    await request(app.getHttpServer())
      .get(`${baseUrl}/users/me`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          id: customer.id,
          role: 'CUSTOMER',
        });
        expect(body).not.toHaveProperty('passwordHash');
      });

    await request(app.getHttpServer())
      .post(`${baseUrl}/bookings`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        roomId: room.id,
        startAt: bangkokStart(getFutureBangkokDate(20), 9),
        durationHours: 1,
        guestCount: 1,
      })
      .expect(403);

    await request(app.getHttpServer())
      .get(`${baseUrl}/users/accounts`)
      .set('Authorization', `Bearer ${staffToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get(`${baseUrl}/users/accounts`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('creates bookings, enforces capacity and operating hours, and supports status decisions', async () => {
    const date = getFutureBangkokDate(21);
    const booking = await createBooking(customerToken, date, 9);

    expect(booking).toMatchObject({
      room: { id: room.id },
      status: 'PENDING',
      guestCount: 2,
      subtotal: '25.00',
      cancellationFee: '2.50',
    });

    await request(app.getHttpServer())
      .post(`${baseUrl}/bookings`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        roomId: room.id,
        startAt: bangkokStart(date, 12),
        durationHours: 1,
        guestCount: 9,
      })
      .expect(400);

    await request(app.getHttpServer())
      .post(`${baseUrl}/bookings`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        roomId: room.id,
        startAt: bangkokStart(date, 7),
        durationHours: 1,
        guestCount: 1,
      })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`${baseUrl}/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        startAt: bangkokStart(date, 21),
        durationHours: 2,
      })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`${baseUrl}/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ status: 'CONFIRMED' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`${baseUrl}/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'CONFIRMED' })
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe('CONFIRMED'));

    await request(app.getHttpServer())
      .get(`${baseUrl}/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${secondCustomerToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .get(`${baseUrl}/bookings`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ id: booking.id }),
          ]),
        );
      });
  });

  it('rejects overlaps, permits different dates and adjacent intervals, and releases nonblocking statuses', async () => {
    const date = getFutureBangkokDate(22);
    const existing = await createBooking(customerToken, date, 8, 2);

    await request(app.getHttpServer())
      .post(`${baseUrl}/bookings`)
      .set('Authorization', `Bearer ${secondCustomerToken}`)
      .send({
        roomId: room.id,
        startAt: bangkokStart(date, 9),
        durationHours: 4,
        guestCount: 2,
      })
      .expect(409);

    const nextDay = await createBooking(
      secondCustomerToken,
      getFutureBangkokDate(23),
      8,
      2,
    );
    const adjacent = await createBooking(secondCustomerToken, date, 10, 2);

    await request(app.getHttpServer())
      .patch(`${baseUrl}/bookings/${existing.id}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'REJECTED' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`${baseUrl}/bookings/${adjacent.id}/cancel`)
      .set('Authorization', `Bearer ${secondCustomerToken}`)
      .expect(200);

    const intervals = await request(app.getHttpServer())
      .get(`${baseUrl}/rooms/${room.id}/availability`)
      .query({ date })
      .expect(200);
    expect(intervals.body).toEqual([]);

    const replacement = await createBooking(customerToken, date, 8, 2);
    await request(app.getHttpServer())
      .patch(`${baseUrl}/bookings/${replacement.id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);

    expect(nextDay.status).toBe('PENDING');
  });

  it('returns only blocking intervals and clips crossing-midnight rows to each date', async () => {
    const date = getFutureBangkokDate(24);
    const startAt = new Date(`${date}T23:00:00+07:00`);
    const endAt = new Date(startAt.getTime() + 2 * 60 * 60 * 1000);
    await dataSource.query(
      `INSERT INTO "bookings"
         ("customer_id", "room_id", "start_at", "end_at", "guest_count", "status")
       VALUES ($1, $2, $3, $4, 1, 'PENDING')`,
      [customer.id, room.id, startAt, endAt],
    );

    const firstDate = await request(app.getHttpServer())
      .get(`${baseUrl}/rooms/${room.id}/availability`)
      .query({ date })
      .expect(200);
    const nextDate = await request(app.getHttpServer())
      .get(`${baseUrl}/rooms/${room.id}/availability`)
      .query({ date: getFutureBangkokDate(25) })
      .expect(200);

    expect(firstDate.body).toEqual([
      {
        startAt: startAt.toISOString(),
        endAt: new Date(`${getFutureBangkokDate(25)}T00:00:00+07:00`).toISOString(),
      },
    ]);
    expect(nextDate.body).toEqual([
      {
        startAt: new Date(`${getFutureBangkokDate(25)}T00:00:00+07:00`).toISOString(),
        endAt: endAt.toISOString(),
      },
    ]);
  });

  it('allows at most one concurrent overlapping booking', async () => {
    const date = getFutureBangkokDate(26);
    const payload = {
      roomId: room.id,
      startAt: bangkokStart(date, 14),
      durationHours: 2,
      guestCount: 2,
    };

    const responses = await Promise.all([
      request(app.getHttpServer())
        .post(`${baseUrl}/bookings`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(payload),
      request(app.getHttpServer())
        .post(`${baseUrl}/bookings`)
        .set('Authorization', `Bearer ${secondCustomerToken}`)
        .send(payload),
    ]);

    expect(
      responses
        .map(({ status }) => status)
        .sort((first, second) => first - second),
    ).toEqual([201, 409]);
  });
});
