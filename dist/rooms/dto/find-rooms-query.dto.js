var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, } from 'class-validator';
export var RoomSortField;
(function (RoomSortField) {
    RoomSortField["NAME"] = "name";
    RoomSortField["CAPACITY"] = "capacity";
    RoomSortField["HOURLY_RATE"] = "hourlyRate";
    RoomSortField["CREATED_AT"] = "createdAt";
})(RoomSortField || (RoomSortField = {}));
export var SortDirection;
(function (SortDirection) {
    SortDirection["ASC"] = "ASC";
    SortDirection["DESC"] = "DESC";
})(SortDirection || (SortDirection = {}));
export class FindRoomsQueryDto {
    search;
    minCapacity;
    maxCapacity;
    minHourlyRate;
    maxHourlyRate;
    amenity;
    page = 1;
    pageSize = 20;
    sortBy = RoomSortField.NAME;
    sortOrder = SortDirection.ASC;
}
__decorate([
    ApiPropertyOptional({ maxLength: 100, example: 'Cedar' }),
    IsOptional(),
    IsString(),
    MaxLength(100),
    __metadata("design:type", String)
], FindRoomsQueryDto.prototype, "search", void 0);
__decorate([
    ApiPropertyOptional({ minimum: 1, example: 4 }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], FindRoomsQueryDto.prototype, "minCapacity", void 0);
__decorate([
    ApiPropertyOptional({ minimum: 1, example: 12 }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], FindRoomsQueryDto.prototype, "maxCapacity", void 0);
__decorate([
    ApiPropertyOptional({ minimum: 0, example: 20 }),
    IsOptional(),
    Type(() => Number),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(0),
    Max(9999999999.99),
    __metadata("design:type", Number)
], FindRoomsQueryDto.prototype, "minHourlyRate", void 0);
__decorate([
    ApiPropertyOptional({ minimum: 0, example: 100 }),
    IsOptional(),
    Type(() => Number),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(0),
    Max(9999999999.99),
    __metadata("design:type", Number)
], FindRoomsQueryDto.prototype, "maxHourlyRate", void 0);
__decorate([
    ApiPropertyOptional({ maxLength: 100, example: 'Whiteboard' }),
    IsOptional(),
    IsString(),
    MaxLength(100),
    __metadata("design:type", String)
], FindRoomsQueryDto.prototype, "amenity", void 0);
__decorate([
    ApiPropertyOptional({ minimum: 1, default: 1 }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Object)
], FindRoomsQueryDto.prototype, "page", void 0);
__decorate([
    ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 }),
    IsOptional(),
    Type(() => Number),
    IsInt(),
    Min(1),
    Max(100),
    __metadata("design:type", Object)
], FindRoomsQueryDto.prototype, "pageSize", void 0);
__decorate([
    ApiPropertyOptional({ enum: RoomSortField, default: RoomSortField.NAME }),
    IsOptional(),
    IsEnum(RoomSortField),
    __metadata("design:type", Object)
], FindRoomsQueryDto.prototype, "sortBy", void 0);
__decorate([
    ApiPropertyOptional({ enum: SortDirection, default: SortDirection.ASC }),
    IsOptional(),
    IsEnum(SortDirection),
    __metadata("design:type", Object)
], FindRoomsQueryDto.prototype, "sortOrder", void 0);
//# sourceMappingURL=find-rooms-query.dto.js.map