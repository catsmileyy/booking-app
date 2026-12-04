var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class ApiErrorResponseDto {
    status;
    message;
    errorCode;
    timestamp;
    path;
}
__decorate([
    ApiProperty({ example: 409 }),
    __metadata("design:type", Number)
], ApiErrorResponseDto.prototype, "status", void 0);
__decorate([
    ApiProperty({
        oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
        example: 'This room is no longer available for the selected time.',
    }),
    __metadata("design:type", Object)
], ApiErrorResponseDto.prototype, "message", void 0);
__decorate([
    ApiPropertyOptional({ example: 'CONFLICT' }),
    __metadata("design:type", String)
], ApiErrorResponseDto.prototype, "errorCode", void 0);
__decorate([
    ApiProperty({ format: 'date-time', example: '2030-06-15T02:00:00.000Z' }),
    __metadata("design:type", String)
], ApiErrorResponseDto.prototype, "timestamp", void 0);
__decorate([
    ApiProperty({ example: '/api/v1/bookings' }),
    __metadata("design:type", String)
], ApiErrorResponseDto.prototype, "path", void 0);
//# sourceMappingURL=api-error-response.dto.js.map