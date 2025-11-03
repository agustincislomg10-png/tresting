import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
// Definimos los roles disponibles
export enum UserRole {
  ADMIN = 'ADMIN',
  DEV = 'DEV', // Desarrollador
  STAFF_MANAGER = 'STAFF_MANAGER', // Staff Manager
  MODERATOR = 'MODERATOR',
  STAFF = 'STAFF',
  MEDIA = 'MEDIA',
  USER = 'USER'
}

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => {
  const { SetMetadata } = require('@nestjs/common');
  return SetMetadata(ROLES_KEY, roles);
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    
    if (!user) {
      throw new ForbiddenException('Usuario no autenticado');
    }

    // Parse user roles from string (comma-separated) to array
    const userRoles = user.roles ? user.roles.split(',').map((role: string) => role.trim().toUpperCase()) : [];
    
    // Check if user has any of the required roles
    const hasRole = requiredRoles.some((role) => userRoles.includes(role.toString()));
    
    if (!hasRole) {
      throw new ForbiddenException(
        `Acceso denegado. Se requiere uno de los siguientes roles: ${requiredRoles.join(', ')}`
      );
    }

    return true;
  }
}

// Guard para verificar si el usuario es el propietario del recurso
@Injectable()
export class OwnershipGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const { user, params } = request;

    if (!user) {
      throw new ForbiddenException('Usuario no autenticado');
    }

    // Si es admin o moderador, permitir acceso
    const userRoles = user.roles ? user.roles.split(',').map((role: string) => role.trim().toUpperCase()) : [];
    if (userRoles.includes(UserRole.ADMIN.toString()) || userRoles.includes(UserRole.MODERATOR.toString())) {
      return true;
    }

    // Verificar si el usuario es el propietario
    const resourceUserId = params.userId || request.body?.userId;
    
    if (resourceUserId && user.id !== resourceUserId) {
      throw new ForbiddenException('No tienes permisos para acceder a este recurso');
    }

    return true;
  }
}

// Guard para verificar permisos específicos
export const PERMISSIONS_KEY = 'permissions';
export const RequirePermissions = (...permissions: string[]) => {
  const { SetMetadata } = require('@nestjs/common');
  return SetMetadata(PERMISSIONS_KEY, permissions);
};

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    
    if (!user) {
      throw new ForbiddenException('Usuario no autenticado');
    }

    // Definir permisos por rol
    const rolePermissions = {
      [UserRole.ADMIN]: [
        'manage_users',
        'manage_posts',
        'create_posts',
        'delete_posts',
        'toggle_post_status',
        'manage_tickets',
        'manage_applications',
        'moderate_content',
        'view_analytics',
        'manage_categories',
      ],
      [UserRole.DEV]: [
        'manage_posts',
        'create_posts',
        'toggle_post_status',
        'moderate_content',
        'manage_categories',
      ],
      [UserRole.STAFF_MANAGER]: [
        'manage_posts',
        'create_posts',
        'toggle_post_status',
        'moderate_content',
        'manage_tickets',
        'view_applications',
      ],
      [UserRole.MODERATOR]: [
        'moderate_content',
        'manage_posts',
        'manage_tickets',
        'view_applications',
      ],
      [UserRole.STAFF]: [
        'view_applications',
        'manage_tickets',
      ],
      [UserRole.MEDIA]: [
        'manage_posts',
        'moderate_content',
      ],
      [UserRole.USER]: [],
    };

    // Parse user roles from string (comma-separated) to array
    const userRoles = user.roles ? user.roles.split(',').map((role: string) => role.trim().toUpperCase()) : [];
    
    // Get all permissions for user's roles
    let userPermissions: string[] = [];
    userRoles.forEach(role => {
      const roleEnum = UserRole[role as keyof typeof UserRole];
      if (roleEnum && rolePermissions[roleEnum]) {
        userPermissions = [...userPermissions, ...rolePermissions[roleEnum]];
      }
    });
    
    // Remove duplicates
    userPermissions = [...new Set(userPermissions)];

    const hasPermission = requiredPermissions.every(permission =>
      userPermissions.includes(permission)
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Acceso denegado. Se requieren los siguientes permisos: ${requiredPermissions.join(', ')}`
      );
    }

    return true;
  }
}