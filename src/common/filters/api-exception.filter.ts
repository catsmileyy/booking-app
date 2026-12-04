import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { mapDatabaseError } from '../errors/database-error.mapper.js';

interface ApiErrorResponse {
  status: number;
  message: string | string[];
  errorCode?: string;
  timestamp: string;
  path: string;
}

const errorCodeByStatus: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
  [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const mappedException = mapDatabaseError(exception) ?? exception;
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const status =
      mappedException instanceof HttpException
        ? mappedException.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    if (response.headersSent) {
      this.logUnexpectedException(mappedException);
      return;
    }

    const body: ApiErrorResponse = {
      status,
      message: getErrorMessage(mappedException, status),
      timestamp: new Date().toISOString(),
      path: request.originalUrl || request.url,
    };
    const errorCode = getErrorCode(mappedException, status);
    if (errorCode !== undefined) {
      body.errorCode = errorCode;
    }

    if (!(mappedException instanceof HttpException) || status >= 500) {
      this.logUnexpectedException(mappedException);
    }

    response.status(status).json(body);
  }

  private logUnexpectedException(exception: unknown): void {
    const details =
      exception instanceof Error
        ? (exception.stack ?? exception.message)
        : String(exception);
    this.logger.error('Unhandled exception while processing HTTP request', details);
  }
}

function getErrorMessage(exception: unknown, status: number): string | string[] {
  if (!(exception instanceof HttpException) || status >= 500) {
    return 'Internal server error';
  }

  const response = exception.getResponse();
  if (typeof response === 'string') {
    return response;
  }

  if (
    typeof response === 'object' &&
    response !== null &&
    'message' in response &&
    (typeof response.message === 'string' ||
      (Array.isArray(response.message) &&
        response.message.every((item) => typeof item === 'string')))
  ) {
    return response.message;
  }

  return exception.message;
}

function getErrorCode(exception: unknown, status: number): string | undefined {
  if (exception instanceof HttpException) {
    const response = exception.getResponse();
    if (
      typeof response === 'object' &&
      response !== null &&
      'errorCode' in response &&
      typeof response.errorCode === 'string'
    ) {
      return response.errorCode;
    }
  }

  return errorCodeByStatus[status];
}
