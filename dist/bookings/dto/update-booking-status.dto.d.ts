import { BookingStatus } from '../../database/entities/booking.entity.js';
declare const staffBookingDecisions: readonly [BookingStatus.CONFIRMED, BookingStatus.REJECTED];
export declare class UpdateBookingStatusDto {
    status: (typeof staffBookingDecisions)[number];
}
export {};
