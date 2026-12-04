var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { IsDateString, IsInt, Matches, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class CreateBookingDto {
    roomId;
    startAt;
    durationHours;
    guestCount;
}
__decorate([
    ApiProperty({ minimum: 1, example: 1 }),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], CreateBookingDto.prototype, "roomId", void 0);
__decorate([
    ApiProperty({
        format: 'date-time',
        description: 'ISO 8601 timestamp including a timezone offset. The booking must fit within 08:00-22:00 Asia/Bangkok time on one calendar day.',
        example: '2030-06-15T09:00:00+07:00',
    }),
    IsDateString({ strict: true, strictSeparator: true }),
    Matches(/(?:Z|[+-]\d{2}:\d{2})$/, {
        message: 'startAt must include a timezone offset',
    }),
    __metadata("design:type", String)
], CreateBookingDto.prototype, "startAt", void 0);
__decorate([
    ApiProperty({ minimum: 1, maximum: 8, example: 2 }),
    IsInt(),
    Min(1),
    Max(8),
    __metadata("design:type", Number)
], CreateBookingDto.prototype, "durationHours", void 0);
__decorate([
    ApiProperty({ minimum: 1, example: 4 }),
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], CreateBookingDto.prototype, "guestCount", void 0);
//# sourceMappingURL=create-booking.dto.js.map