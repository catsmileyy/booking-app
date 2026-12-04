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
import { IsEnum } from 'class-validator';
import { UserRole } from '../enums/user-role.enum.js';
import { CreateUserDto } from './user.dto.js';
export class CreateManagedAccountDto extends CreateUserDto {
    role;
}
__decorate([
    ApiProperty({ enum: UserRole, example: UserRole.CUSTOMER }),
    IsEnum(UserRole),
    __metadata("design:type", String)
], CreateManagedAccountDto.prototype, "role", void 0);
//# sourceMappingURL=create-managed-account.dto.js.map