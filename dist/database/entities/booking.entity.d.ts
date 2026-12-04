import { User } from './user.entity.js';
import { Room } from './room.entity.js';
export declare enum BookingStatus {
    PENDING = "PENDING",
    CONFIRMED = "CONFIRMED",
    REJECTED = "REJECTED",
    CANCELLED = "CANCELLED",
    COMPLETED = "COMPLETED"
}
export declare class Booking {
    id: number;
    customer: User;
    customerId: number;
    room: Room;
    roomId: number;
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
