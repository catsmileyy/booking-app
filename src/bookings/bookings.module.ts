import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { AuthorizationModule } from '../authorization/authorization.module.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Booking } from '../database/entities/booking.entity.js';
import { RoomsModule } from '../rooms/rooms.module.js';

@Module({
  controllers: [BookingsController],
  providers: [BookingsService],
  imports: [
    TypeOrmModule.forFeature([Booking]),
    RoomsModule,
    AuthorizationModule,
  ],
})
export class BookingsModule {}
