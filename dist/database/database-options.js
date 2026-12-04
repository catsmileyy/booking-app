import { Booking } from './entities/booking.entity.js';
import { Room } from './entities/room.entity.js';
import { User } from './entities/user.entity.js';
import { InitialRoomBookingSchema1795580000000 } from './migrations/InitialRoomBookingSchema1795580000000.js';
import { RemoveRoomAvailability1795581000000 } from './migrations/RemoveRoomAvailability1795581000000.js';
import { RemoveRoomActiveFlag1795582000000 } from './migrations/RemoveRoomActiveFlag1795582000000.js';
import { RemoveRoomStaffAssignment1795583000000 } from './migrations/RemoveRoomStaffAssignment1795583000000.js';
import { RemoveBookingDuration1795584000000 } from './migrations/RemoveBookingDuration1795584000000.js';
import { CalculateBookingAmounts1795585000000 } from './migrations/CalculateBookingAmounts1795585000000.js';
export function createDatabaseOptions(databaseUrl) {
    return {
        type: 'postgres',
        url: databaseUrl,
        entities: [User, Room, Booking],
        migrations: [
            InitialRoomBookingSchema1795580000000,
            RemoveRoomAvailability1795581000000,
            RemoveRoomActiveFlag1795582000000,
            RemoveRoomStaffAssignment1795583000000,
            RemoveBookingDuration1795584000000,
            CalculateBookingAmounts1795585000000,
        ],
        synchronize: false,
    };
}
//# sourceMappingURL=database-options.js.map