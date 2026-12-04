var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ApiProperty } from '@nestjs/swagger';
export class BookingCustomerResponseDto {
    id;
    username;
    name;
}
__decorate([
    ApiProperty({ example: 7 }),
    __metadata("design:type", Number)
], BookingCustomerResponseDto.prototype, "id", void 0);
__decorate([
    ApiProperty({ example: 'demo.customer' }),
    __metadata("design:type", String)
], BookingCustomerResponseDto.prototype, "username", void 0);
__decorate([
    ApiProperty({ nullable: true, example: 'Jordan Customer' }),
    __metadata("design:type", Object)
], BookingCustomerResponseDto.prototype, "name", void 0);
export class BookingRoomResponseDto {
    id;
    name;
    capacity;
    hourlyRate;
    amenities;
}
__decorate([
    ApiProperty({ example: 1 }),
    __metadata("design:type", Number)
], BookingRoomResponseDto.prototype, "id", void 0);
__decorate([
    ApiProperty({ example: 'Cedar Meeting Room' }),
    __metadata("design:type", String)
], BookingRoomResponseDto.prototype, "name", void 0);
__decorate([
    ApiProperty({ example: 8 }),
    __metadata("design:type", Number)
], BookingRoomResponseDto.prototype, "capacity", void 0);
__decorate([
    ApiProperty({ example: '45.00' }),
    __metadata("design:type", String)
], BookingRoomResponseDto.prototype, "hourlyRate", void 0);
__decorate([
    ApiProperty({ type: [String], example: ['Whiteboard', 'Projector'] }),
    __metadata("design:type", Array)
], BookingRoomResponseDto.prototype, "amenities", void 0);
export class BookingResponseDto {
    id;
    customer;
    room;
    startAt;
    endAt;
    guestCount;
    status;
    subtotal;
    cancellationFee;
    cancellationReason;
    createdAt;
    updatedAt;
}
__decorate([
    ApiProperty({ example: 42 }),
    __metadata("design:type", Number)
], BookingResponseDto.prototype, "id", void 0);
__decorate([
    ApiProperty({ type: BookingCustomerResponseDto }),
    __metadata("design:type", BookingCustomerResponseDto)
], BookingResponseDto.prototype, "customer", void 0);
__decorate([
    ApiProperty({ type: BookingRoomResponseDto }),
    __metadata("design:type", BookingRoomResponseDto)
], BookingResponseDto.prototype, "room", void 0);
__decorate([
    ApiProperty({ format: 'date-time', example: '2030-06-15T02:00:00.000Z' }),
    __metadata("design:type", Date)
], BookingResponseDto.prototype, "startAt", void 0);
__decorate([
    ApiProperty({ format: 'date-time', example: '2030-06-15T04:00:00.000Z' }),
    __metadata("design:type", Date)
], BookingResponseDto.prototype, "endAt", void 0);
__decorate([
    ApiProperty({ example: 4 }),
    __metadata("design:type", Number)
], BookingResponseDto.prototype, "guestCount", void 0);
__decorate([
    ApiProperty({
        enum: ['PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED'],
        example: 'PENDING',
    }),
    __metadata("design:type", String)
], BookingResponseDto.prototype, "status", void 0);
__decorate([
    ApiProperty({ example: '90.00' }),
    __metadata("design:type", String)
], BookingResponseDto.prototype, "subtotal", void 0);
__decorate([
    ApiProperty({ example: '9.00' }),
    __metadata("design:type", String)
], BookingResponseDto.prototype, "cancellationFee", void 0);
__decorate([
    ApiProperty({ nullable: true, example: null }),
    __metadata("design:type", Object)
], BookingResponseDto.prototype, "cancellationReason", void 0);
__decorate([
    ApiProperty({ format: 'date-time', example: '2030-06-01T10:00:00.000Z' }),
    __metadata("design:type", Date)
], BookingResponseDto.prototype, "createdAt", void 0);
__decorate([
    ApiProperty({ format: 'date-time', example: '2030-06-01T10:00:00.000Z' }),
    __metadata("design:type", Date)
], BookingResponseDto.prototype, "updatedAt", void 0);
//# sourceMappingURL=booking-response.dto.js.map