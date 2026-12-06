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
export class MonthlyBookingCountDto {
    month;
    count;
    revenue;
}
__decorate([
    ApiProperty({
        description: 'Booking start month in Asia/Bangkok time.',
        example: '2030-06',
        pattern: '^\\d{4}-\\d{2}$',
    }),
    __metadata("design:type", String)
], MonthlyBookingCountDto.prototype, "month", void 0);
__decorate([
    ApiProperty({ minimum: 0, example: 18 }),
    __metadata("design:type", Number)
], MonthlyBookingCountDto.prototype, "count", void 0);
__decorate([
    ApiProperty({
        description: 'Booking revenue grouped by start month. Confirmed and completed bookings use their subtotal; cancelled bookings use their cancellation fee. Amounts are decimal strings.',
        example: '1250.00',
        pattern: '^\\d+\\.\\d{2}$',
    }),
    __metadata("design:type", String)
], MonthlyBookingCountDto.prototype, "revenue", void 0);
//# sourceMappingURL=monthly-booking-count.dto.js.map