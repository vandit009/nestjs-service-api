import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest();
    const user = request.user as { role?: string; permissions?: string[] } | undefined;

    if (!requiredRoles && !requiredPermissions) return true;
    if (!user) throw new ForbiddenException('Not authorized');

    if (requiredRoles && requiredRoles.length > 0) {
      if (!user.role || !requiredRoles.includes(user.role)) {
        throw new ForbiddenException('Missing required role');
      }
    }

    if (requiredPermissions && requiredPermissions.length > 0) {
      const userPerms = new Set(user.permissions ?? []);
      const missing = requiredPermissions.filter((p) => !userPerms.has(p));
      if (missing.length > 0) {
        throw new ForbiddenException('Missing required permissions');
      }
    }

    return true;
  }
}
