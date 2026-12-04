export class RemoveRoomStaffAssignment1795583000000 {
    name = 'RemoveRoomStaffAssignment1795583000000';
    async up(queryRunner) {
        await queryRunner.query('ALTER TABLE "rooms" DROP COLUMN "staff_id"');
    }
    async down(queryRunner) {
        await queryRunner.query('ALTER TABLE "rooms" ADD COLUMN "staff_id" integer');
        await queryRunner.query(`
      ALTER TABLE "rooms"
      ADD CONSTRAINT "rooms_staff_id_fkey"
      FOREIGN KEY ("staff_id") REFERENCES "users"("id") ON DELETE SET NULL
    `);
    }
}
//# sourceMappingURL=RemoveRoomStaffAssignment1795583000000.js.map