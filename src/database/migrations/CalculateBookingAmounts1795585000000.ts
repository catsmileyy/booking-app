import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CalculateBookingAmounts1795585000000
  implements MigrationInterface
{
  name = 'CalculateBookingAmounts1795585000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE FUNCTION calculate_booking_amounts()
      RETURNS trigger AS $$
      DECLARE
        room_hourly_rate numeric(12, 2);
        booking_duration_hours numeric;
      BEGIN
        SELECT "hourly_rate"
        INTO room_hourly_rate
        FROM "rooms"
        WHERE "id" = NEW."room_id";

        IF NOT FOUND THEN
          RAISE EXCEPTION 'Room with ID % does not exist', NEW."room_id"
            USING ERRCODE = '23503';
        END IF;

        booking_duration_hours :=
          EXTRACT(EPOCH FROM (NEW."end_at" - NEW."start_at")) / 3600;
        NEW."subtotal" :=
          ROUND(room_hourly_rate * booking_duration_hours, 2);

        IF TG_OP = 'INSERT' THEN
          NEW."cancellation_fee" := ROUND(NEW."subtotal" * 0.10, 2);
        ELSIF NEW."cancellation_fee" IS NOT DISTINCT FROM OLD."cancellation_fee" THEN
          NEW."cancellation_fee" := ROUND(NEW."subtotal" * 0.10, 2);
        END IF;

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
    await queryRunner.query(`
      CREATE TRIGGER "bookings_calculate_amounts_on_insert"
      BEFORE INSERT ON "bookings"
      FOR EACH ROW
      EXECUTE FUNCTION calculate_booking_amounts()
    `);
    await queryRunner.query(`
      CREATE TRIGGER "bookings_recalculate_amounts_on_interval_update"
      BEFORE UPDATE OF "room_id", "start_at", "end_at" ON "bookings"
      FOR EACH ROW
      WHEN (
        OLD."room_id" IS DISTINCT FROM NEW."room_id"
        OR OLD."start_at" IS DISTINCT FROM NEW."start_at"
        OR OLD."end_at" IS DISTINCT FROM NEW."end_at"
      )
      EXECUTE FUNCTION calculate_booking_amounts()
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TRIGGER "bookings_recalculate_amounts_on_interval_update"
      ON "bookings"
    `);
    await queryRunner.query(`
      DROP TRIGGER "bookings_calculate_amounts_on_insert" ON "bookings"
    `);
    await queryRunner.query('DROP FUNCTION calculate_booking_amounts()');
  }
}
