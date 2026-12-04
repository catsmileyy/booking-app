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
import { UserRole } from '../enums/user-role.enum.js';
export class UserResponseDto {
    id;
    username;
    email;
    name;
    role;
}
__decorate([
    ApiProperty({ example: 12 }),
    __metadata("design:type", Number)
], UserResponseDto.prototype, "id", void 0);
__decorate([
    ApiProperty({ example: 'demo.customer' }),
    __metadata("design:type", String)
], UserResponseDto.prototype, "username", void 0);
__decorate([
    ApiProperty({ example: 'customer@example.com' }),
    __metadata("design:type", Object)
], UserResponseDto.prototype, "email", void 0);
__decorate([
    ApiProperty({ nullable: true, example: 'Jordan Customer' }),
    __metadata("design:type", Object)
], UserResponseDto.prototype, "name", void 0);
__decorate([
    ApiProperty({ enum: UserRole, example: UserRole.CUSTOMER }),
    __metadata("design:type", String)
], UserResponseDto.prototype, "role", void 0);
//# sourceMappingURL=user-response.dto.js.map