var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { GoneException, Injectable, NotFoundException, } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
const SCAN_SESSION_TTL_MS = 5 * 60 * 1000;
let CheckoutScansService = class CheckoutScansService {
    sessions = new Map();
    create(ownerId) {
        this.removeExpiredSessions();
        const token = randomUUID();
        const expiresAt = Date.now() + SCAN_SESSION_TTL_MS;
        this.sessions.set(token, { ownerId, expiresAt, scannedAt: null });
        return { token, expiresAt: new Date(expiresAt).toISOString() };
    }
    getStatus(token, ownerId) {
        const session = this.getSession(token);
        if (session.ownerId !== ownerId) {
            throw new NotFoundException('Checkout scan session was not found.');
        }
        return {
            status: session.scannedAt === null ? 'pending' : 'scanned',
            expiresAt: new Date(session.expiresAt).toISOString(),
        };
    }
    markScanned(token) {
        const session = this.getSession(token);
        session.scannedAt ??= Date.now();
        return {
            status: 'scanned',
            expiresAt: new Date(session.expiresAt).toISOString(),
        };
    }
    getSession(token) {
        const session = this.sessions.get(token);
        if (!session) {
            throw new NotFoundException('Checkout scan session was not found.');
        }
        if (session.expiresAt <= Date.now()) {
            this.sessions.delete(token);
            throw new GoneException('Checkout scan session has expired.');
        }
        return session;
    }
    removeExpiredSessions() {
        const now = Date.now();
        for (const [token, session] of this.sessions) {
            if (session.expiresAt <= now)
                this.sessions.delete(token);
        }
    }
};
CheckoutScansService = __decorate([
    Injectable()
], CheckoutScansService);
export { CheckoutScansService };
//# sourceMappingURL=checkout-scans.service.js.map