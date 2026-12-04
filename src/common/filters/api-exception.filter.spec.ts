import { jest } from '@jest/globals';
import {
  ArgumentsHost,
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import type { Request, Response } from 'express';
import { ApiExceptionFilter } from './api-exception.filter.js';

describe('ApiExceptionFilter', () => {
  let filter: ApiExceptionFilter;
  let response: Response;
  let status: ReturnType<typeof jest.fn>;
  let json: ReturnType<typeof jest.fn>;

  beforeEach(() => {
    filter = new ApiExceptionFilter();
    status = jest.fn().mockReturnThis();
    json = jest.fn();
    response = {
      headersSent: false,
      status,
      json,
    } as unknown as Response;
  });

  it('formats HTTP errors and preserves validation messages', () => {
    const exception = new BadRequestException([
      'roomId must be an integer number',
    ]);

    filter.catch(exception, createHost(response));

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: HttpStatus.BAD_REQUEST,
        message: ['roomId must be an integer number'],
        errorCode: 'BAD_REQUEST',
        path: '/api/v1/bookings?roomId=invalid',
        timestamp: expect.any(String),
      }),
    );
    expect(Number.isNaN(Date.parse(json.mock.calls[0][0].timestamp))).toBe(false);
  });

  it('preserves a domain-specific error code from an HTTP exception', () => {
    const exception = new HttpException(
      { message: 'Slot is unavailable', errorCode: 'ROOM_UNAVAILABLE' },
      HttpStatus.CONFLICT,
    );

    filter.catch(exception, createHost(response));

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: HttpStatus.CONFLICT,
        message: 'Slot is unavailable',
        errorCode: 'ROOM_UNAVAILABLE',
      }),
    );
  });

  it('maps known unique database constraints to conflict responses', () => {
    const exception = createQueryFailedError(
      'INSERT INTO "users"',
      '23505',
      'users_email_unique',
    );

    filter.catch(exception, createHost(response));

    expect(status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: HttpStatus.CONFLICT,
        message: 'Email already exists',
        errorCode: 'CONFLICT',
      }),
    );
  });

  it('maps booking exclusion errors to a conflict response', () => {
    const exception = createQueryFailedError(
      'INSERT INTO "bookings"',
      '23P01',
      'bookings_room_time_no_overlap',
    );

    filter.catch(exception, createHost(response));

    expect(status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'This room is no longer available for the selected time.',
      }),
    );
  });

  it('maps known foreign-key errors according to the failed operation', () => {
    const deleteError = createQueryFailedError(
      'DELETE FROM "rooms"',
      '23503',
      'bookings_room_id_fkey',
    );
    filter.catch(deleteError, createHost(response));

    expect(status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Records referenced by booking history cannot be deleted.',
      }),
    );

    status.mockClear();
    json.mockClear();

    const insertError = createQueryFailedError(
      'INSERT INTO "bookings"',
      '23503',
      'bookings_room_id_fkey',
    );
    filter.catch(insertError, createHost(response));

    expect(status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'The booking customer or room no longer exists.',
      }),
    );
  });

  it('maps known check constraints to a bad request response', () => {
    const exception = createQueryFailedError(
      'INSERT INTO "bookings"',
      '23514',
      'bookings_guest_count_check',
    );

    filter.catch(exception, createHost(response));

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'One or more values violate database constraints.',
      }),
    );
  });

  it('does not expose or translate unknown database errors', () => {
    const loggerError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const exception = createQueryFailedError(
      'SELECT secret_column',
      'XX000',
      'unexpected_internal_failure',
    );

    filter.catch(exception, createHost(response));

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Internal server error',
      }),
    );
    expect(json.mock.calls[0][0]).not.toHaveProperty('errorCode');
    expect(JSON.stringify(json.mock.calls[0][0])).not.toContain(
      'unexpected_internal_failure',
    );
    expect(loggerError).toHaveBeenCalledTimes(1);
    loggerError.mockRestore();
  });

  it('hides unexpected exception details and logs the exception', () => {
    const loggerError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const exception = new Error('database password should not be exposed');

    filter.catch(exception, createHost(response));

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Internal server error',
        path: '/api/v1/bookings?roomId=invalid',
      }),
    );
    expect(JSON.stringify(json.mock.calls[0][0])).not.toContain(
      'database password',
    );
    expect(loggerError).toHaveBeenCalledTimes(1);
    loggerError.mockRestore();
  });
});

function createQueryFailedError(
  query: string,
  code: string,
  constraint: string,
): QueryFailedError {
  const driverError = Object.assign(new Error('database details'), {
    code,
    constraint,
  });
  return new QueryFailedError(query, [], driverError);
}

function createHost(response: Response): ArgumentsHost {
  const request = {
    originalUrl: '/api/v1/bookings?roomId=invalid',
    url: '/api/v1/bookings?roomId=invalid',
  } as Request;

  return {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;
}
