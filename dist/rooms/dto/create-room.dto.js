var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Transform, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayUnique, IsArray, IsInt, IsNumber, IsString, Matches, Max, MaxLength, Min, } from 'class-validator';
export class CreateRoomDto {
    name;
    description;
    capacity;
    hourlyRate;
    amenities;
}
__decorate([
    ApiProperty({ maxLength: 150, example: 'Cedar Meeting Room' }),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    Matches(/\S/),
    MaxLength(150),
    __metadata("design:type", String)
], CreateRoomDto.prototype, "name", void 0);
__decorate([
    ApiProperty({
        maxLength: 5000,
        example: 'A quiet room for meetings and workshops.',
    }),
    Transform(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    IsString(),
    Matches(/\S/),
    MaxLength(5000),
    __metadata("design:type", String)
], CreateRoomDto.prototype, "description", void 0);
__decorate([
    ApiProperty({ minimum: 1, example: 8 }),
    Type(() => Number),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], CreateRoomDto.prototype, "capacity", void 0);
__decorate([
    ApiProperty({ minimum: 0, maximum: 9999999999.99, example: 45 }),
    Type(() => Number),
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(0),
    Max(9999999999.99),
    __metadata("design:type", Number)
], CreateRoomDto.prototype, "hourlyRate", void 0);
__decorate([
    ApiProperty({
        type: [String],
        maxItems: 30,
        uniqueItems: true,
        example: ['Whiteboard', 'Projector'],
    }),
    Transform(({ value }) => Array.isArray(value)
        ? value.map((amenity) => typeof amenity === 'string' ? amenity.trim() : amenity)
        : value),
    IsArray(),
    ArrayMaxSize(30),
    ArrayUnique(),
    IsString({ each: true }),
    Matches(/\S/, { each: true }),
    MaxLength(100, { each: true }),
    __metadata("design:type", Array)
], CreateRoomDto.prototype, "amenities", void 0);
//# sourceMappingURL=create-room.dto.js.map