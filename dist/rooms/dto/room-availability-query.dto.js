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
import { IsDateString, Matches } from 'class-validator';
export class RoomAvailabilityQueryDto {
    date;
}
__decorate([
    ApiProperty({
        description: 'Calendar date in Asia/Bangkok time.',
        example: '2030-06-15',
        pattern: '^\\d{4}-\\d{2}-\\d{2}$',
    }),
    IsDateString({ strict: true, strictSeparator: true }),
    Matches(/^\d{4}-\d{2}-\d{2}$/),
    __metadata("design:type", String)
], RoomAvailabilityQueryDto.prototype, "date", void 0);
//# sourceMappingURL=room-availability-query.dto.js.map