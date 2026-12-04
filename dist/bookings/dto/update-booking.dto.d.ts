import { CreateBookingDto } from './create-booking.dto.js';
declare const UpdateBookingDto_base: import("@nestjs/common").Type<Partial<CreateBookingDto>>;
export declare class UpdateBookingDto extends UpdateBookingDto_base {
    subtotal?: number;
    cancellationFee?: number;
}
export {};
