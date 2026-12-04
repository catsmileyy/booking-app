import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  RelationId,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity.js';
import { Room } from './room.entity.js';

export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

@Entity({ name: 'bookings' })
@Index('bookings_customer_created_at_index', ['customer', 'createdAt'])
@Check('bookings_time_range_check', '"end_at" > "start_at"')
@Check(
  'bookings_duration_range_check',
  `"end_at" >= "start_at" + INTERVAL '1 hour' AND "end_at" <= "start_at" + INTERVAL '8 hours' AND EXTRACT(EPOCH FROM ("end_at" - "start_at")) % 3600 = 0`,
)
@Check('bookings_guest_count_check', '"guest_count" > 0')
@Check('bookings_subtotal_check', '"subtotal" >= 0')
@Check('bookings_cancellation_fee_check', '"cancellation_fee" >= 0')
export class Booking {
  @PrimaryGeneratedColumn({ type: 'integer' })
  id: number;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'customer_id',
    foreignKeyConstraintName: 'bookings_customer_id_fkey',
  })
  customer: User;

  @RelationId((booking: Booking) => booking.customer)
  customerId: number;

  @ManyToOne(() => Room, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'room_id',
    foreignKeyConstraintName: 'bookings_room_id_fkey',
  })
  room: Room;

  @RelationId((booking: Booking) => booking.room)
  roomId: number;

  @Column({ name: 'start_at', type: 'timestamptz' })
  startAt: Date;

  @Column({ name: 'end_at', type: 'timestamptz' })
  endAt: Date;

  @Column({ name: 'guest_count', type: 'integer' })
  guestCount: number;

  @Column({
    type: 'enum',
    enum: BookingStatus,
    enumName: 'booking_status_enum',
    default: BookingStatus.PENDING,
  })
  status: BookingStatus;

  @Column({ type: 'numeric', precision: 14, scale: 2 })
  subtotal: string;

  @Column({
    name: 'cancellation_fee',
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
  })
  cancellationFee: string;

  @Column({ name: 'cancellation_reason', type: 'text', nullable: true })
  cancellationReason: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
