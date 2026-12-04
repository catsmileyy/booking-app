import type { UserRole } from '../users/enums/user-role.enum.js';
export declare const requiredRolesMetadataKey = "requiredRoles";
export declare function Roles(...roles: UserRole[]): import("@nestjs/common").CustomDecorator<string>;
