var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, } from '@nestjs/authentication';
import { UsersService } from '../../users/users.service.js';
let JwtAuthProvider = class JwtAuthProvider extends JwtBearerProvider {
    usersService;
    constructor(usersService, registry) {
        super();
        this.usersService = usersService;
        registry.registerProvider(this);
    }
    async validate(claims) {
        const userId = Number(claims.sub);
        if (!Number.isSafeInteger(userId) || userId < 1) {
            return null;
        }
        return (await this.usersService.findById(userId)) ?? null;
    }
};
JwtAuthProvider = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [UsersService,
        AuthenticationRegistry])
], JwtAuthProvider);
export { JwtAuthProvider };
//# sourceMappingURL=jwt-auth.provider.js.map