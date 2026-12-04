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
export class RoomResponseDto {
    id;
    name;
    description;
    capacity;
    amenities;
    hourlyRate;
    createdAt;
    updatedAt;
}
__decorate([
    ApiProperty({ example: 1 }),
    __metadata("design:type", Number)
], RoomResponseDto.prototype, "id", void 0);
__decorate([
    ApiProperty({ example: 'Cedar Meeting Room' }),
    __metadata("design:type", String)
], RoomResponseDto.prototype, "name", void 0);
__decorate([
    ApiProperty({ example: 'A quiet room for meetings and workshops.' }),
    __metadata("design:type", String)
], RoomResponseDto.prototype, "description", void 0);
__decorate([
    ApiProperty({ example: 8 }),
    __metadata("design:type", Number)
], RoomResponseDto.prototype, "capacity", void 0);
__decorate([
    ApiProperty({ type: [String], example: ['Whiteboard', 'Projector'] }),
    __metadata("design:type", Array)
], RoomResponseDto.prototype, "amenities", void 0);
__decorate([
    ApiProperty({ example: '45.00' }),
    __metadata("design:type", String)
], RoomResponseDto.prototype, "hourlyRate", void 0);
__decorate([
    ApiProperty({ format: 'date-time', example: '2030-06-01T10:00:00.000Z' }),
    __metadata("design:type", Date)
], RoomResponseDto.prototype, "createdAt", void 0);
__decorate([
    ApiProperty({ format: 'date-time', example: '2030-06-01T10:00:00.000Z' }),
    __metadata("design:type", Date)
], RoomResponseDto.prototype, "updatedAt", void 0);
export class RoomListResponseDto {
    data;
    page;
    pageSize;
    total;
    totalPages;
}
__decorate([
    ApiProperty({ type: [RoomResponseDto] }),
    __metadata("design:type", Array)
], RoomListResponseDto.prototype, "data", void 0);
__decorate([
    ApiProperty({ example: 1 }),
    __metadata("design:type", Number)
], RoomListResponseDto.prototype, "page", void 0);
__decorate([
    ApiProperty({ example: 20 }),
    __metadata("design:type", Number)
], RoomListResponseDto.prototype, "pageSize", void 0);
__decorate([
    ApiProperty({ example: 3 }),
    __metadata("design:type", Number)
], RoomListResponseDto.prototype, "total", void 0);
__decorate([
    ApiProperty({ example: 1 }),
    __metadata("design:type", Number)
], RoomListResponseDto.prototype, "totalPages", void 0);
export class RoomAvailabilityIntervalDto {
    startAt;
    endAt;
}
__decorate([
    ApiProperty({
        format: 'date-time',
        example: '2030-06-15T02:00:00.000Z',
    }),
    __metadata("design:type", String)
], RoomAvailabilityIntervalDto.prototype, "startAt", void 0);
__decorate([
    ApiProperty({
        format: 'date-time',
        example: '2030-06-15T04:00:00.000Z',
    }),
    __metadata("design:type", String)
], RoomAvailabilityIntervalDto.prototype, "endAt", void 0);
//# sourceMappingURL=room-response.dto.js.map