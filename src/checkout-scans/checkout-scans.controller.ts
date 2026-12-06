import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { CheckoutScansService } from './checkout-scans.service.js';

@ApiTags('Checkout Scans')
@Controller('checkout-scans')
export class CheckoutScansController {
  constructor(private readonly checkoutScansService: CheckoutScansService) {}

  @Post()
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Create a short-lived checkout scan session',
    description:
      'Creates a five-minute demo scan session for the authenticated customer.',
  })
  @ApiCreatedResponse({
    schema: {
      example: {
        token: 'f04de6f8-0eec-47dc-8ba3-c473548f288f',
        expiresAt: '2030-06-15T02:05:00.000Z',
      },
    },
  })
  create(@CurrentUser() user: AuthenticatedUser) {
    return this.checkoutScansService.create(user.id);
  }

  @Get(':token')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Get the status of a checkout scan session',
    description:
      'Only the customer who created the session can check whether it has been scanned.',
  })
  @ApiOkResponse({
    schema: {
      example: {
        status: 'pending',
        expiresAt: '2030-06-15T02:05:00.000Z',
      },
    },
  })
  getStatus(
    @Param('token', new ParseUUIDPipe()) token: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.checkoutScansService.getStatus(token, user.id);
  }

  @Post(':token/scan')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Acknowledge opening a demo checkout QR',
    description:
      'The short-lived QR token acknowledges a scan; it does not confirm or process a payment.',
  })
  @ApiOkResponse({
    schema: {
      example: {
        status: 'scanned',
        expiresAt: '2030-06-15T02:05:00.000Z',
      },
    },
  })
  scan(@Param('token', new ParseUUIDPipe()) token: string) {
    return this.checkoutScansService.markScanned(token);
  }
}
