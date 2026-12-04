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
import { IsDateString, Matches, Validate, ValidatorConstraint, } from 'class-validator';
let DateRangeOrderConstraint = class DateRangeOrderConstraint {
    validate(endDate, args) {
        const startDate = args.object.startDate;
        if (typeof startDate !== 'string' ||
            typeof endDate !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
            !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
            return true;
        }
        return startDate <= endDate;
    }
    defaultMessage() {
        return 'endDate must be on or after startDate';
    }
};
DateRangeOrderConstraint = __decorate([
    ValidatorConstraint({ name: 'dateRangeOrder', async: false })
], DateRangeOrderConstraint);
export class MonthlyBookingCountQueryDto {
    startDate;
    endDate;
}
__decorate([
    ApiProperty({
        description: 'Inclusive start calendar date in YYYY-MM-DD format.',
        example: '2030-01-01',
        pattern: '^\\d{4}-\\d{2}-\\d{2}$',
    }),
    IsDateString({ strict: true, strictSeparator: true }),
    Matches(/^\d{4}-\d{2}-\d{2}$/),
    __metadata("design:type", String)
], MonthlyBookingCountQueryDto.prototype, "startDate", void 0);
__decorate([
    ApiProperty({
        description: 'Inclusive end calendar date in YYYY-MM-DD format.',
        example: '2030-12-31',
        pattern: '^\\d{4}-\\d{2}-\\d{2}$',
    }),
    IsDateString({ strict: true, strictSeparator: true }),
    Matches(/^\d{4}-\d{2}-\d{2}$/),
    Validate(DateRangeOrderConstraint),
    __metadata("design:type", String)
], MonthlyBookingCountQueryDto.prototype, "endDate", void 0);
//# sourceMappingURL=monthly-booking-count-query.dto.js.map