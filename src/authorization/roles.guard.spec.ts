import { jest } from '@jest/globals';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  const getAllAndOverride = jest.fn();
  const reflector = {
    getAllAndOverride,
  } as unknown as Reflector;
  const guard = new RolesGuard(reflector);

  beforeEach(() => getAllAndOverride.mockReset());

  function createContext(user?: AuthenticatedUser): ExecutionContext {
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    } as unknown as ExecutionContext;
  }

  it('allows a user whose role is listed', () => {
    getAllAndOverride.mockReturnValue([UserRole.CUSTOMER]);

    expect(
      guard.canActivate(
        createContext({ id: 1, username: 'customer', role: UserRole.CUSTOMER }),
      ),
    ).toBe(true);
  });

  it('rejects users whose role is not listed', () => {
    getAllAndOverride.mockReturnValue([UserRole.ADMIN]);

    expect(() =>
      guard.canActivate(
        createContext({ id: 1, username: 'customer', role: UserRole.CUSTOMER }),
      ),
    ).toThrow(ForbiddenException);
  });

  it('allows endpoints without role metadata', () => {
    getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(createContext())).toBe(true);
  });
});
