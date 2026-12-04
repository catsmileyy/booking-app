import type { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveRoomStaffAssignment1795583000000
  implements MigrationInterface
{
  name = 'RemoveRoomStaffAssignment1795583000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "rooms" DROP COLUMN "staff_id"');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "rooms" ADD COLUMN "staff_id" integer');
    await queryRunner.query(`
      ALTER TABLE "rooms"
      ADD CONSTRAINT "rooms_staff_id_fkey"
      FOREIGN KEY ("staff_id") REFERENCES "users"("id") ON DELETE SET NULL
    `);
  }
}
