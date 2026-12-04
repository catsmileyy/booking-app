var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { AuthorizationModule } from '../authorization/authorization.module.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Booking } from '../database/entities/booking.entity.js';
import { RoomsModule } from '../rooms/rooms.module.js';
let BookingsModule = class BookingsModule {
};
BookingsModule = __decorate([
    Module({
        controllers: [BookingsController],
        providers: [BookingsService],
        imports: [
            TypeOrmModule.forFeature([Booking]),
            RoomsModule,
            AuthorizationModule,
        ],
    })
], BookingsModule);
export { BookingsModule };
//# sourceMappingURL=bookings.module.js.map