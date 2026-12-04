import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  Matches,
  Validate,
  ValidatorConstraint,
  type ValidatorConstraintInterface,
} from 'class-validator';
import type { ValidationArguments } from 'class-validator';

@ValidatorConstraint({ name: 'dateRangeOrder', async: false })
class DateRangeOrderConstraint implements ValidatorConstraintInterface {
  validate(endDate: unknown, args: ValidationArguments): boolean {
    const startDate = (args.object as MonthlyBookingCountQueryDto).startDate;
    if (
      typeof startDate !== 'string' ||
      typeof endDate !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(endDate)
    ) {
      return true;
    }

    return startDate <= endDate;
  }

  defaultMessage(): string {
    return 'endDate must be on or after startDate';
  }
}

export class MonthlyBookingCountQueryDto {
  @ApiProperty({
    description: 'Inclusive start calendar date in YYYY-MM-DD format.',
    example: '2030-01-01',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
  })
  @IsDateString({ strict: true, strictSeparator: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  startDate: string;

  @ApiProperty({
    description: 'Inclusive end calendar date in YYYY-MM-DD format.',
    example: '2030-12-31',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
  })
  @IsDateString({ strict: true, strictSeparator: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @Validate(DateRangeOrderConstraint)
  endDate: string;
}
