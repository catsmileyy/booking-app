var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var ApiExceptionFilter_1;
import { Catch, HttpException, HttpStatus, Logger, } from '@nestjs/common';
import { mapDatabaseError } from '../errors/database-error.mapper.js';
const errorCodeByStatus = {
    [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
    [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
    [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
    [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
    [HttpStatus.CONFLICT]: 'CONFLICT',
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
    [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
};
let ApiExceptionFilter = ApiExceptionFilter_1 = class ApiExceptionFilter {
    logger = new Logger(ApiExceptionFilter_1.name);
    catch(exception, host) {
        const mappedException = mapDatabaseError(exception) ?? exception;
        const http = host.switchToHttp();
        const request = http.getRequest();
        const response = http.getResponse();
        const status = mappedException instanceof HttpException
            ? mappedException.getStatus()
            : HttpStatus.INTERNAL_SERVER_ERROR;
        if (response.headersSent) {
            this.logUnexpectedException(mappedException);
            return;
        }
        const body = {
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
    logUnexpectedException(exception) {
        const details = exception instanceof Error
            ? (exception.stack ?? exception.message)
            : String(exception);
        this.logger.error('Unhandled exception while processing HTTP request', details);
    }
};
ApiExceptionFilter = ApiExceptionFilter_1 = __decorate([
    Catch()
], ApiExceptionFilter);
export { ApiExceptionFilter };
function getErrorMessage(exception, status) {
    if (!(exception instanceof HttpException) || status >= 500) {
        return 'Internal server error';
    }
    const response = exception.getResponse();
    if (typeof response === 'string') {
        return response;
    }
    if (typeof response === 'object' &&
        response !== null &&
        'message' in response &&
        (typeof response.message === 'string' ||
            (Array.isArray(response.message) &&
                response.message.every((item) => typeof item === 'string')))) {
        return response.message;
    }
    return exception.message;
}
function getErrorCode(exception, status) {
    if (exception instanceof HttpException) {
        const response = exception.getResponse();
        if (typeof response === 'object' &&
            response !== null &&
            'errorCode' in response &&
            typeof response.errorCode === 'string') {
            return response.errorCode;
        }
    }
    return errorCodeByStatus[status];
}
//# sourceMappingURL=api-exception.filter.js.map