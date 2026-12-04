import type { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveBookingDuration1795584000000
  implements MigrationInterface
{
  name = 'RemoveBookingDuration1795584000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "bookings"
      DROP CONSTRAINT "bookings_duration_check",
      DROP CONSTRAINT "bookings_duration_matches_range_check",
      DROP COLUMN "duration_hours",
      ADD CONSTRAINT "bookings_duration_range_check"
        CHECK (
          "end_at" >= "start_at" + INTERVAL '1 hour'
          AND "end_at" <= "start_at" + INTERVAL '8 hours'
          AND EXTRACT(EPOCH FROM ("end_at" - "start_at")) % 3600 = 0
        )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "bookings"
      DROP CONSTRAINT "bookings_duration_range_check",
      ADD COLUMN "duration_hours" smallint
    `);
    await queryRunner.query(`
      UPDATE "bookings"
      SET "duration_hours" =
        (EXTRACT(EPOCH FROM ("end_at" - "start_at")) / 3600)::smallint
    `);
    await queryRunner.query(`
      ALTER TABLE "bookings"
      ALTER COLUMN "duration_hours" SET NOT NULL,
      ADD CONSTRAINT "bookings_duration_check"
        CHECK ("duration_hours" BETWEEN 1 AND 8),
      ADD CONSTRAINT "bookings_duration_matches_range_check"
        CHECK (
          "end_at" = "start_at" + "duration_hours" * INTERVAL '1 hour'
        )
    `);
  }
}
