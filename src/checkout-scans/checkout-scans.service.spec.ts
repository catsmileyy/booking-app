import { jest } from '@jest/globals';
import { GoneException, NotFoundException } from '@nestjs/common';
import { CheckoutScansService } from './checkout-scans.service.js';

describe('CheckoutScansService', () => {
  let service: CheckoutScansService;

  beforeEach(() => {
    service = new CheckoutScansService();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('lets only the creating user read status and records a scan', () => {
    const session = service.create(7);

    expect(service.getStatus(session.token, 7).status).toBe('pending');
    expect(() => service.getStatus(session.token, 8)).toThrow(
      NotFoundException,
    );
    expect(service.markScanned(session.token).status).toBe('scanned');
    expect(service.getStatus(session.token, 7).status).toBe('scanned');
  });

  it('expires scan sessions after five minutes', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2030-06-15T02:00:00.000Z'));

    const session = service.create(7);
    jest.advanceTimersByTime(5 * 60 * 1000);

    expect(() => service.getStatus(session.token, 7)).toThrow(GoneException);
    expect(() => service.markScanned(session.token)).toThrow(
      NotFoundException,
    );
  });
});
