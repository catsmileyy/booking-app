var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Check, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn, } from 'typeorm';
let Room = class Room {
    id;
    name;
    description;
    capacity;
    amenities;
    hourlyRate;
    createdAt;
    updatedAt;
};
__decorate([
    PrimaryGeneratedColumn({ type: 'integer' }),
    __metadata("design:type", Number)
], Room.prototype, "id", void 0);
__decorate([
    Column({ type: 'varchar', length: 150 }),
    __metadata("design:type", String)
], Room.prototype, "name", void 0);
__decorate([
    Column({ type: 'text' }),
    __metadata("design:type", String)
], Room.prototype, "description", void 0);
__decorate([
    Column({ name: 'guest_capacity', type: 'integer' }),
    __metadata("design:type", Number)
], Room.prototype, "capacity", void 0);
__decorate([
    Column({ type: 'jsonb', default: () => "'[]'::jsonb" }),
    __metadata("design:type", Array)
], Room.prototype, "amenities", void 0);
__decorate([
    Column({ name: 'hourly_rate', type: 'numeric', precision: 12, scale: 2 }),
    __metadata("design:type", String)
], Room.prototype, "hourlyRate", void 0);
__decorate([
    CreateDateColumn({ name: 'created_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], Room.prototype, "createdAt", void 0);
__decorate([
    UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }),
    __metadata("design:type", Date)
], Room.prototype, "updatedAt", void 0);
Room = __decorate([
    Entity({ name: 'rooms' }),
    Check('rooms_guest_capacity_check', '"guest_capacity" > 0'),
    Check('rooms_hourly_rate_check', '"hourly_rate" >= 0')
], Room);
export { Room };
//# sourceMappingURL=room.entity.js.map