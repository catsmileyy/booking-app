import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { CheckoutScansService } from './checkout-scans.service.js';
export declare class CheckoutScansController {
    private readonly checkoutScansService;
    constructor(checkoutScansService: CheckoutScansService);
    create(user: AuthenticatedUser): {
        token: `${string}-${string}-${string}-${string}-${string}`;
        expiresAt: string;
    };
    getStatus(token: string, user: AuthenticatedUser): {
        readonly status: "pending" | "scanned";
        readonly expiresAt: string;
    };
    scan(token: string): {
        status: "scanned";
        expiresAt: string;
    };
}
