import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

const uniqueConstraintMessages: Record<string, string> = {
  users_username_unique: 'Username already exists',
  users_email_unique: 'Email already exists',
};

const checkConstraints = new Set([
  'rooms_guest_capacity_check',
  'rooms_hourly_rate_check',
  'bookings_time_range_check',
  'bookings_duration_range_check',
  'bookings_guest_count_check',
  'bookings_subtotal_check',
  'bookings_cancellation_fee_check',
]);

export function mapDatabaseError(error: unknown): Error | undefined {
  if (!(error instanceof QueryFailedError)) {
    return undefined;
  }

  const driverError = getDriverError(error);
  if (!driverError) {
    return undefined;
  }

  if (
    driverError.code === '23505' &&
    driverError.constraint !== undefined
  ) {
    const message = uniqueConstraintMessages[driverError.constraint];
    return message ? new ConflictException(message) : undefined;
  }

  if (
    driverError.code === '23P01' &&
    driverError.constraint === 'bookings_room_time_no_overlap'
  ) {
    return new ConflictException(
      'This room is no longer available for the selected time.',
    );
  }

  if (
    driverError.code === '23503' &&
    (driverError.constraint === 'bookings_room_id_fkey' ||
      driverError.constraint === 'bookings_customer_id_fkey')
  ) {
    if (isDeleteQuery(error.query)) {
      return new ConflictException(
        'Records referenced by booking history cannot be deleted.',
      );
    }

    return new NotFoundException(
      'The booking customer or room no longer exists.',
    );
  }

  if (
    driverError.code === '23514' &&
    driverError.constraint !== undefined &&
    checkConstraints.has(driverError.constraint)
  ) {
    return new BadRequestException(
      'One or more values violate database constraints.',
    );
  }

  return undefined;
}

interface PostgresDriverError {
  code: string;
  constraint?: string;
}

function getDriverError(
  error: QueryFailedError,
): PostgresDriverError | undefined {
  const driverError: unknown = error.driverError;
  if (
    typeof driverError !== 'object' ||
    driverError === null ||
    !('code' in driverError) ||
    typeof driverError.code !== 'string'
  ) {
    return undefined;
  }

  const constraint =
    'constraint' in driverError && typeof driverError.constraint === 'string'
      ? driverError.constraint
      : undefined;

  return { code: driverError.code, constraint };
}

function isDeleteQuery(query: string): boolean {
  return /^\s*DELETE\b/i.test(query);
}
