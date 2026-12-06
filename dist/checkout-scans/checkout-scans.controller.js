var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags, } from '@nestjs/swagger';
import { CheckoutScansService } from './checkout-scans.service.js';
let CheckoutScansController = class CheckoutScansController {
    checkoutScansService;
    constructor(checkoutScansService) {
        this.checkoutScansService = checkoutScansService;
    }
    create(user) {
        return this.checkoutScansService.create(user.id);
    }
    getStatus(token, user) {
        return this.checkoutScansService.getStatus(token, user.id);
    }
    scan(token) {
        return this.checkoutScansService.markScanned(token);
    }
};
__decorate([
    Post(),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Create a short-lived checkout scan session',
        description: 'Creates a five-minute demo scan session for the authenticated customer.',
    }),
    ApiCreatedResponse({
        schema: {
            example: {
                token: 'f04de6f8-0eec-47dc-8ba3-c473548f288f',
                expiresAt: '2030-06-15T02:05:00.000Z',
            },
        },
    }),
    __param(0, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CheckoutScansController.prototype, "create", null);
__decorate([
    Get(':token'),
    ApiBearerAuth('access-token'),
    ApiOperation({
        summary: 'Get the status of a checkout scan session',
        description: 'Only the customer who created the session can check whether it has been scanned.',
    }),
    ApiOkResponse({
        schema: {
            example: {
                status: 'pending',
                expiresAt: '2030-06-15T02:05:00.000Z',
            },
        },
    }),
    __param(0, Param('token', new ParseUUIDPipe())),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], CheckoutScansController.prototype, "getStatus", null);
__decorate([
    Post(':token/scan'),
    Public(),
    HttpCode(HttpStatus.OK),
    ApiOperation({
        summary: 'Acknowledge opening a demo checkout QR',
        description: 'The short-lived QR token acknowledges a scan; it does not confirm or process a payment.',
    }),
    ApiOkResponse({
        schema: {
            example: {
                status: 'scanned',
                expiresAt: '2030-06-15T02:05:00.000Z',
            },
        },
    }),
    __param(0, Param('token', new ParseUUIDPipe())),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], CheckoutScansController.prototype, "scan", null);
CheckoutScansController = __decorate([
    ApiTags('Checkout Scans'),
    Controller('checkout-scans'),
    __metadata("design:paramtypes", [CheckoutScansService])
], CheckoutScansController);
export { CheckoutScansController };
//# sourceMappingURL=checkout-scans.controller.js.map