import { SetMetadata } from '@nestjs/common';
export const requiredRolesMetadataKey = 'requiredRoles';
export function Roles(...roles) {
    return SetMetadata(requiredRolesMetadataKey, roles);
}
//# sourceMappingURL=roles.decorator.js.map