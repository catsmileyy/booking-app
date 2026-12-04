import type { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveRoomActiveFlag1795582000000 implements MigrationInterface {
  name = 'RemoveRoomActiveFlag1795582000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "rooms" DROP COLUMN "is_active"');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "rooms"
      ADD COLUMN "is_active" boolean NOT NULL DEFAULT true
    `);
  }
}
