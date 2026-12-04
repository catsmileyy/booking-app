var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, RelationId, UpdateDateColumn, } from 'typeorm';
import { User } from './user.entity.js';
import { Room } from './room.entity.js';
export var BookingStatus;
(function (BookingStatus) {
    BookingStatus["PENDING"] = "PENDING";
    BookingStatus["CONFIRMED"] = "CONFIRMED";
    BookingStatus["REJECTED"] = "REJECTED";
    BookingStatus["CANCELLED"] = "CANCELLED";
    BookingStatus["COMPLETED"] = "COMPLETED";
})(BookingStatus || (BookingStatus = {}));
let Booking = class Booking {
    id;
    customer;
    customerId;
    room;
    roomId;
    startAt;
    endAt;
    guestCount;
    status;
    subtotal;
    cancellationFee;
    cancellationReason;
    createdAt;
    updatedAt;
};
__decorate([
    PrimaryGeneratedColumn({ type: 'integer' }),
    __metadata("design:type", Number)
], Booking.prototype, "id", void 0);
__decorate([
    ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' }),
    JoinColumn({
        name: 'customer_id',
        foreignKeyConstraintName: 'bookings_customer_id_fkey',
    }),
    __metadata("design:type", User)
], Booking.prototype, "customer", void 0);
__decorate([
    RelationId((booking) => booking.customer),
    __metadata("design:type", Number)
], Booking.prototype, "customerId", void 0);
__decorate([
    ManyToOne(() => Room, { nullable: false, onDelete: 'RESTRICT' }),
    JoinColumn({
        name: 'room_id',
        foreignKeyConstraintName: 'bookings_room_id_fkey',
    }),
    __metadata("design:type", Room)
], Booking.prototype, "room", void 0);
__decorate([
    RelationId((booking) => booking.room),
    __metadata("design:type", Number)
], Booking.prototype, "roomId", void 0);
__decorate([
    Column({ name: 'start_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], Booking.prototype, "startAt", void 0);
__decorate([
    Column({ name: 'end_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], Booking.prototype, "endAt", void 0);
__decorate([
    Column({ name: 'guest_count', type: 'integer' }),
    __metadata("design:type", Number)
], Booking.prototype, "guestCount", void 0);
__decorate([
    Column({
        type: 'enum',
        enum: BookingStatus,
        enumName: 'booking_status_enum',
        default: BookingStatus.PENDING,
    }),
    __metadata("design:type", String)
], Booking.prototype, "status", void 0);
__decorate([
    Column({ type: 'numeric', precision: 14, scale: 2 }),
    __metadata("design:type", String)
], Booking.prototype, "subtotal", void 0);
__decorate([
    Column({
        name: 'cancellation_fee',
        type: 'numeric',
        precision: 14,
        scale: 2,
        default: 0,
    }),
    __metadata("design:type", String)
], Booking.prototype, "cancellationFee", void 0);
__decorate([
    Column({ name: 'cancellation_reason', type: 'text', nullable: true }),
    __metadata("design:type", Object)
], Booking.prototype, "cancellationReason", void 0);
__decorate([
    CreateDateColumn({ name: 'created_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], Booking.prototype, "createdAt", void 0);
__decorate([
    UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], Booking.prototype, "updatedAt", void 0);
Booking = __decorate([
    Entity({ name: 'bookings' }),
    Index('bookings_customer_created_at_index', ['customer', 'createdAt']),
    Check('bookings_time_range_check', '"end_at" > "start_at"'),
    Check('bookings_duration_range_check', `"end_at" >= "start_at" + INTERVAL '1 hour' AND "end_at" <= "start_at" + INTERVAL '8 hours' AND EXTRACT(EPOCH FROM ("end_at" - "start_at")) % 3600 = 0`),
    Check('bookings_guest_count_check', '"guest_count" > 0'),
    Check('bookings_subtotal_check', '"subtotal" >= 0'),
    Check('bookings_cancellation_fee_check', '"cancellation_fee" >= 0')
], Booking);
export { Booking };
//# sourceMappingURL=booking.entity.js.map