import type { BookingStatus } from '../../database/entities/booking.entity.js';
export declare class BookingCustomerResponseDto {
    id: number;
    username: string;
    name: string | null;
}
export declare class BookingRoomResponseDto {
    id: number;
    name: string;
    capacity: number;
    hourlyRate: string;
    amenities: string[];
}
export declare class BookingResponseDto {
    id: number;
    customer: BookingCustomerResponseDto;
    room: BookingRoomResponseDto;
    startAt: Date;
    endAt: Date;
    guestCount: number;
    status: BookingStatus;
    subtotal: string;
    cancellationFee: string;
    cancellationReason: string | null;
    createdAt: Date;
    updatedAt: Date;
}
