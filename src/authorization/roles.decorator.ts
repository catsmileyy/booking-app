import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '../users/enums/user-role.enum.js';

export const requiredRolesMetadataKey = 'requiredRoles';

export function Roles(...roles: UserRole[]) {
  return SetMetadata(requiredRolesMetadataKey, roles);
}
