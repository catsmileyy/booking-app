import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule, getSchemaPath } from '@nestjs/swagger';
import { ApiExceptionFilter } from './common/filters/api-exception.filter.js';
import { ApiErrorResponseDto } from './common/dto/api-error-response.dto.js';
async function bootstrap() {
    const app = await NestFactory.create(AppModule, {
        instrument: ObserveInstrument,
    });
    app.enableShutdownHooks();
    app.useGlobalPipes(new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
    }));
    app.useGlobalFilters(new ApiExceptionFilter());
    app.setGlobalPrefix('api/v1');
    app.enableCors();
    const swaggerConfig = new DocumentBuilder()
        .setTitle('Room Booking API')
        .setDescription('API for room catalog, reservations, authentication, and reviews. Protected endpoints use the JWT access token returned by POST /api/v1/auth/login.')
        .setVersion('1.0')
        .addTag('Authentication', 'User sign-in for customers, staff, and admins.')
        .addTag('Users', 'Customer registration, self-service profiles, and admin account management.')
        .addTag('Rooms', 'Public room catalog and staff room management.')
        .addTag('Bookings', 'Customer reservations and staff booking operations.')
        .addTag('Reviews', 'Public review lookup and authenticated review management.')
        .addTag('Services', 'Legacy generic service catalog.')
        .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'access-token')
        .addGlobalResponse({
        status: 400,
        description: 'The request is invalid.',
        content: {
            'application/json': {
                schema: { $ref: getSchemaPath(ApiErrorResponseDto) },
            },
        },
    })
        .addGlobalResponse({
        status: 401,
        description: 'Authentication is required or the token is invalid.',
        content: {
            'application/json': {
                schema: { $ref: getSchemaPath(ApiErrorResponseDto) },
            },
        },
    })
        .addGlobalResponse({
        status: 403,
        description: 'The authenticated user is not allowed to perform this action.',
        content: {
            'application/json': {
                schema: { $ref: getSchemaPath(ApiErrorResponseDto) },
            },
        },
    })
        .addGlobalResponse({
        status: 404,
        description: 'The requested resource was not found.',
        content: {
            'application/json': {
                schema: { $ref: getSchemaPath(ApiErrorResponseDto) },
            },
        },
    })
        .addGlobalResponse({
        status: 409,
        description: 'The request conflicts with existing data or availability.',
        content: {
            'application/json': {
                schema: { $ref: getSchemaPath(ApiErrorResponseDto) },
            },
        },
    })
        .addGlobalResponse({
        status: 500,
        description: 'An unexpected server error occurred.',
        content: {
            'application/json': {
                schema: { $ref: getSchemaPath(ApiErrorResponseDto) },
            },
        },
    })
        .build();
    const swaggerDocument = () => SwaggerModule.createDocument(app, swaggerConfig, {
        extraModels: [ApiErrorResponseDto],
    });
    SwaggerModule.setup('docs', app, swaggerDocument, {
        useGlobalPrefix: true,
        jsonDocumentUrl: 'docs-json',
    });
    await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
//# sourceMappingURL=main.js.map