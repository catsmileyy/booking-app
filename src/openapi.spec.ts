import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthController } from './auth/auth.controller.js';
import { AuthService } from './auth/auth.service.js';
import { BookingsController } from './bookings/bookings.controller.js';
import { BookingsService } from './bookings/bookings.service.js';
import { ApiErrorResponseDto } from './common/dto/api-error-response.dto.js';
import { ReviewsController } from './reviews/reviews.controller.js';
import { ReviewsService } from './reviews/reviews.service.js';
import { RoomsController } from './rooms/rooms.controller.js';
import { RoomsService } from './rooms/rooms.service.js';
import { ServicesController } from './services/services.controller.js';
import { ServicesService } from './services/services.service.js';
import { UsersController } from './users/users.controller.js';
import { UsersService } from './users/users.service.js';

describe('OpenAPI document', () => {
  it('includes versioned routes, bearer security, request schemas, and examples', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [
        AuthController,
        BookingsController,
        ReviewsController,
        RoomsController,
        ServicesController,
        UsersController,
      ],
      providers: [
        { provide: AuthService, useValue: {} },
        { provide: BookingsService, useValue: {} },
        { provide: ReviewsService, useValue: {} },
        { provide: RoomsService, useValue: {} },
        { provide: ServicesService, useValue: {} },
        { provide: UsersService, useValue: {} },
      ],
    }).compile();
    const app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');

    try {
      const document = SwaggerModule.createDocument(
        app,
        new DocumentBuilder()
          .setTitle('Room Booking API')
          .addBearerAuth(
            { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
            'access-token',
          )
          .build(),
        { extraModels: [ApiErrorResponseDto] },
      );
      const roomList = document.paths['/api/v1/rooms']?.get;
      const roomFilter = document.paths['/api/v1/rooms/filter']?.get;
      const createBooking = document.paths['/api/v1/bookings']?.post;

      expect(roomList?.parameters ?? []).toHaveLength(0);
      expect(roomList?.responses['200']).toMatchObject({
        content: {
          'application/json': {
            schema: expect.objectContaining({ type: 'array' }),
          },
        },
      });
      expect(roomFilter?.parameters).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'search', in: 'query' }),
          expect.objectContaining({ name: 'minCapacity', in: 'query' }),
          expect.objectContaining({ name: 'page', in: 'query' }),
        ]),
      );
      expect(createBooking?.security).toContainEqual({
        'access-token': [],
      });
      expect(
        document.paths['/api/v1/bookings/reports/status-counts']?.get?.security,
      ).toContainEqual({ 'access-token': [] });
      expect(
        document.paths['/api/v1/bookings/reports/status-counts']?.get
          ?.responses['200'],
      ).toBeDefined();
      expect(
        document.paths['/api/v1/bookings/reports/monthly-counts']?.get?.security,
      ).toContainEqual({ 'access-token': [] });
      expect(
        document.paths['/api/v1/bookings/reports/monthly-counts']?.get?.parameters,
      ).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'startDate', in: 'query' }),
          expect.objectContaining({ name: 'endDate', in: 'query' }),
        ]),
      );
      expect(
        document.paths['/api/v1/auth/login']?.post?.responses['200'],
      ).toBeDefined();
      expect(document.components?.schemas?.CreateBookingDto).toMatchObject({
        properties: expect.objectContaining({
          durationHours: expect.objectContaining({ maximum: 8 }),
        }),
      });
      expect(document.components?.schemas?.CreateUserDto).toMatchObject({
        required: expect.arrayContaining(['name']),
        properties: expect.objectContaining({
          email: expect.objectContaining({ example: 'customer@example.com' }),
          name: expect.objectContaining({ example: 'Jordan Customer' }),
          username: expect.objectContaining({ example: 'demo.customer' }),
          password: expect.objectContaining({
            format: 'password',
            example: 'StrongPassword1!',
          }),
        }),
      });
      expect(
        document.components?.schemas?.CreateManagedAccountDto,
      ).toMatchObject({
        properties: expect.objectContaining({
          role: expect.objectContaining({
            enum: expect.arrayContaining(['CUSTOMER', 'STAFF', 'ADMIN']),
          }),
        }),
      });
      expect(document.components?.schemas?.UpdateAccountDto).toMatchObject({
        properties: expect.objectContaining({
          role: expect.objectContaining({
            enum: expect.arrayContaining(['CUSTOMER', 'STAFF', 'ADMIN']),
          }),
        }),
      });
      expect(document.components?.schemas?.UpdateSelfAccountDto).not.toHaveProperty(
        'properties.role',
      );
      expect(document.paths['/api/v1/users/accounts']?.get?.security).toContainEqual({
        'access-token': [],
      });
      expect(
        document.paths['/api/v1/users/accounts']?.get?.parameters,
      ).toContainEqual(
        expect.objectContaining({
          name: 'role',
          in: 'query',
          schema: expect.objectContaining({
            enum: expect.arrayContaining(['CUSTOMER', 'STAFF', 'ADMIN']),
          }),
        }),
      );
      expect(
        document.paths['/api/v1/users/accounts']?.post?.requestBody,
      ).toBeDefined();
      expect(
        document.paths['/api/v1/users/accounts/{id}']?.patch?.requestBody,
      ).toBeDefined();
      expect(
        document.paths['/api/v1/users/accounts/{id}']?.delete?.responses['204'],
      ).toBeDefined();
      expect(
        document.paths['/api/v1/users/customers/me']?.patch?.security,
      ).toContainEqual({ 'access-token': [] });
      expect(
        document.paths['/api/v1/users/me']?.get?.security,
      ).toContainEqual({ 'access-token': [] });
      expect(
        document.paths['/api/v1/users/customers/me']?.delete?.responses['204'],
      ).toBeDefined();
      expect(document.paths['/api/v1/users/staff/me']?.patch?.security).toContainEqual({
        'access-token': [],
      });
      expect(
        document.paths['/api/v1/users/staff/me']?.delete?.responses['204'],
      ).toBeDefined();
      expect(document.paths['/api/v1/users/customers/me']?.get).toBeUndefined();
      expect(document.paths['/api/v1/users/staff/me']?.get).toBeUndefined();
      expect(document.paths['/api/v1/users/staff']).toBeUndefined();
      expect(
        document.paths['/api/v1/bookings']?.post?.responses['201'],
      ).toMatchObject({
        content: {
          'application/json': {
            example: expect.objectContaining({ status: 'PENDING' }),
          },
        },
      });

      SwaggerModule.setup('docs', app, document, {
        useGlobalPrefix: true,
        jsonDocumentUrl: 'docs-json',
      });
      await app.init();
      const response = await request(app.getHttpServer()).get(
        '/api/v1/docs-json',
      );

      expect(response.status).toBe(200);
      expect(response.body.paths['/api/v1/bookings']).toBeDefined();
    } finally {
      await app.close();
    }
  });
});
