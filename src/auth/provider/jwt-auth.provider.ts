import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { UsersService } from '../../users/users.service.js';
import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface.js';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthenticatedUser> {
  constructor(
    private readonly usersService: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected async validate(
    claims: JwtClaims,
  ): Promise<AuthenticatedUser | null> {
    const userId = Number(claims.sub);

    if (!Number.isSafeInteger(userId) || userId < 1) {
      return null;
    }

    return (await this.usersService.findById(userId)) ?? null;
  }
}