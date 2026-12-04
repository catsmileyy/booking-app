import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'rooms' })
@Check('rooms_guest_capacity_check', '"guest_capacity" > 0')
@Check('rooms_hourly_rate_check', '"hourly_rate" >= 0')
export class Room {
  @PrimaryGeneratedColumn({ type: 'integer' })
  id: number;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'guest_capacity', type: 'integer' })
  capacity: number;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  amenities: string[];

  @Column({ name: 'hourly_rate', type: 'numeric', precision: 12, scale: 2 })
  hourlyRate: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
