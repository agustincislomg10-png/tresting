import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from './roles.guard';
import { DatabaseService } from '../../database/database.service';

// Decoradores para permisos específicos de posts
export const CanCreatePost = () => {
  const { SetMetadata } = require('@nestjs/common');
  return SetMetadata('post-permission', 'create');
};

export const CanDeletePost = () => {
  const { SetMetadata } = require('@nestjs/common');
  return SetMetadata('post-permission', 'delete');
};

export const CanTogglePostStatus = () => {
  const { SetMetadata } = require('@nestjs/common');
  return SetMetadata('post-permission', 'toggle-status');
};

@Injectable()
export class PostPermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector, private readonly databaseService: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.get<string>('post-permission', context.getHandler());
    
    if (!permission) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    
    if (!user) {
      throw new ForbiddenException('Usuario no autenticado');
    }

    // Consultar roles desde la base de datos para evitar datos obsoletos en req.user
    const dbUser = await this.databaseService.user.findUnique({
      where: { id: user.id },
      select: { roles: true },
    });

    // roles puede venir como string CSV (e.g. "ADMIN,USER")
    const rawRoles: string = (dbUser?.roles ?? user.roles ?? '') as string;
    const rolesArray = rawRoles
      .split(',')
      .map((r: string) => r.trim().toUpperCase())
      .map((r: string) => r.replace(/\s+/g, '_')) // Normalizar espacios a guiones bajos (STAFF MANAGER -> STAFF_MANAGER)
      .filter(Boolean);

    // Logs de diagnóstico para entender el estado de roles
    try {
      const source = dbUser?.roles ? 'db' : (user?.roles ? 'req.user' : 'none');
      console.log('[PostPermissionsGuard] Diagnóstico roles', {
        source,
        rawRoles,
        normalized: rolesArray,
        userId: user.id,
        permission,
      });
    } catch {}

    switch (permission) {
      case 'create':
        return this.canCreatePost(rolesArray);
      case 'delete':
        return this.canDeletePost(rolesArray);
      case 'toggle-status':
        return this.canTogglePostStatus(rolesArray);
      default:
        return false;
    }
  }

  private canCreatePost(userRoles: string[]): boolean {
    const allowedRoles = ['ADMIN', 'DEV', 'STAFF_MANAGER'];
    const hasAllowed = userRoles.some((r) => allowedRoles.includes(r));
    if (!hasAllowed) {
      // Log básico de diagnóstico para ayudar a identificar el rol recibido en denegaciones
      console.warn('[PostPermissionsGuard] Denegado crear post. Roles del usuario:', userRoles.join(', '));
      const details = userRoles.length ? ` Roles recibidos: ${userRoles.join(', ')}` : ' Roles recibidos: (vacío)';
      throw new ForbiddenException('No tienes permisos para crear posts. Solo admin, dev y staff manager pueden crear posts.' + details);
    }
    return true;
  }

  private canDeletePost(userRoles: string[]): boolean {
    const allowedRoles = [UserRole.ADMIN];
    const hasAllowed = userRoles.some((r) => allowedRoles.includes(r as UserRole));
    if (!hasAllowed) {
      console.warn('[PostPermissionsGuard] Denegado eliminar post. Roles del usuario:', userRoles.join(', '));
      throw new ForbiddenException('No tienes permisos para eliminar posts. Solo admin puede eliminar posts.');
    }
    return true;
  }

  private canTogglePostStatus(userRoles: string[]): boolean {
    const allowedRoles = ['ADMIN', 'DEV', 'STAFF_MANAGER'];
    const hasAllowed = userRoles.some((r) => allowedRoles.includes(r));
    if (!hasAllowed) {
      console.warn('[PostPermissionsGuard] Denegado cambiar estado de post. Roles del usuario:', userRoles.join(', '));
      throw new ForbiddenException('No tienes permisos para cambiar el estado de posts. Solo admin, dev y staff manager pueden cambiar la visibilidad.');
    }
    return true;
  }
}