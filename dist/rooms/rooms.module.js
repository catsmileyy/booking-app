var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthorizationModule } from '../authorization/authorization.module.js';
import { Booking } from '../database/entities/booking.entity.js';
import { Room } from '../database/entities/room.entity.js';
import { RoomsController } from './rooms.controller.js';
import { RoomsService } from './rooms.service.js';
let RoomsModule = class RoomsModule {
};
RoomsModule = __decorate([
    Module({
        imports: [TypeOrmModule.forFeature([Room, Booking]), AuthorizationModule],
        controllers: [RoomsController],
        providers: [RoomsService],
        exports: [RoomsService],
    })
], RoomsModule);
export { RoomsModule };
//# sourceMappingURL=rooms.module.js.map