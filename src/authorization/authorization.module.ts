import { Module } from '@nestjs/common';
import { AuthorizationModule as NestAuthorizationModule } from '@nestjs/authorization';
import { BookingPolicy } from './policies/booking.policy.js';
import { ReviewPolicy } from './policies/review.policy.js';
import { RolesGuard } from './roles.guard.js';

@Module({
  imports: [
    NestAuthorizationModule.forRoot({
      globalGuard: false,
    }),
  ],
  providers: [BookingPolicy, ReviewPolicy, RolesGuard],
  exports: [NestAuthorizationModule, BookingPolicy, ReviewPolicy, RolesGuard],
})
export class AuthorizationModule {}