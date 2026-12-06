import { Module } from '@nestjs/common';
import { CheckoutScansController } from './checkout-scans.controller.js';
import { CheckoutScansService } from './checkout-scans.service.js';

@Module({
  controllers: [CheckoutScansController],
  providers: [CheckoutScansService],
})
export class CheckoutScansModule {}
