import {
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';

const SCAN_SESSION_TTL_MS = 5 * 60 * 1000;

interface ScanSession {
  ownerId: number;
  expiresAt: number;
  scannedAt: number | null;
}

@Injectable()
export class CheckoutScansService {
  private readonly sessions = new Map<string, ScanSession>();

  create(ownerId: number) {
    this.removeExpiredSessions();

    const token = randomUUID();
    const expiresAt = Date.now() + SCAN_SESSION_TTL_MS;
    this.sessions.set(token, { ownerId, expiresAt, scannedAt: null });

    return { token, expiresAt: new Date(expiresAt).toISOString() };
  }

  getStatus(token: string, ownerId: number) {
    const session = this.getSession(token);
    if (session.ownerId !== ownerId) {
      throw new NotFoundException('Checkout scan session was not found.');
    }

    return {
      status: session.scannedAt === null ? 'pending' : 'scanned',
      expiresAt: new Date(session.expiresAt).toISOString(),
    } as const;
  }

  markScanned(token: string) {
    const session = this.getSession(token);
    session.scannedAt ??= Date.now();

    return {
      status: 'scanned' as const,
      expiresAt: new Date(session.expiresAt).toISOString(),
    };
  }

  private getSession(token: string) {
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

  private removeExpiredSessions() {
    const now = Date.now();
    for (const [token, session] of this.sessions) {
      if (session.expiresAt <= now) this.sessions.delete(token);
    }
  }
}
