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
export class ReviewResponseDto {
    id;
    serviceId;
    authorId;
    authorName;
    rating;
    comment;
}
__decorate([
    ApiProperty({ example: 1 }),
    __metadata("design:type", Number)
], ReviewResponseDto.prototype, "id", void 0);
__decorate([
    ApiProperty({ example: 1 }),
    __metadata("design:type", Number)
], ReviewResponseDto.prototype, "serviceId", void 0);
__decorate([
    ApiProperty({ example: 7 }),
    __metadata("design:type", Number)
], ReviewResponseDto.prototype, "authorId", void 0);
__decorate([
    ApiProperty({ example: 'Jordan Customer' }),
    __metadata("design:type", String)
], ReviewResponseDto.prototype, "authorName", void 0);
__decorate([
    ApiProperty({ minimum: 1, maximum: 5, example: 5 }),
    __metadata("design:type", Number)
], ReviewResponseDto.prototype, "rating", void 0);
__decorate([
    ApiProperty({ example: 'The room was clean and comfortable.' }),
    __metadata("design:type", String)
], ReviewResponseDto.prototype, "comment", void 0);
//# sourceMappingURL=review-response.dto.js.map