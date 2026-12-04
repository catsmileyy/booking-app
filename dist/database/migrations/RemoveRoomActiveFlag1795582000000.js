export class RemoveRoomActiveFlag1795582000000 {
    name = 'RemoveRoomActiveFlag1795582000000';
    async up(queryRunner) {
        await queryRunner.query('ALTER TABLE "rooms" DROP COLUMN "is_active"');
    }
    async down(queryRunner) {
        await queryRunner.query(`
      ALTER TABLE "rooms"
      ADD COLUMN "is_active" boolean NOT NULL DEFAULT true
    `);
    }
}
//# sourceMappingURL=RemoveRoomActiveFlag1795582000000.js.map