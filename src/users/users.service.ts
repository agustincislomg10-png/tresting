import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { USER_ROLES, ROLE_HIERARCHY } from '../common/constants/app.constants';
import { RoleEventsService } from '../realtime/role-events.service';
import { SessionInvalidationService } from '../realtime/session-invalidation.service';

@Injectable()
export class UsersService {
  constructor(
    private databaseService: DatabaseService,
    private readonly roleEvents: RoleEventsService,
    private readonly sessionInvalidation: SessionInvalidationService,
  ) {}

  async create(createUserDto: CreateUserDto) {
    return await this.databaseService.user.create({
      data: createUserDto,
    });
  }

  async findAll() {
    return await this.databaseService.user.findMany({
      select: {
        id: true,
        discordId: true,
        username: true,
        avatar: true,
        roles: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async searchUsers(query: string, limit: number = 10) {
    return this.databaseService.user.findMany({
      where: {
        username: {
          contains: query,
        },
      },
      select: {
        id: true,
        discordId: true,
        username: true,
        avatar: true,
        roles: true,
        createdAt: true,
        updatedAt: true,
      },
      take: limit,
    });
  }

  async findOne(id: string) {
    const user = await this.databaseService.user.findUnique({
      where: { id },
      select: {
        id: true,
        discordId: true,
        username: true,
        avatar: true,
        roles: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    }

    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    const user = await this.findOne(id);
    
    return await this.databaseService.user.update({
      where: { id },
      data: updateUserDto,
    });
  }

  // Establecer el rol principal directamente (uso interno: bot/servicios)
  async setMainRole(id: string, role: string) {
    await this.findOne(id);
    return await this.databaseService.user.update({
      where: { id },
      data: { roles: role },
    });
  }

  async remove(id: string) {
    const user = await this.findOne(id);
    
    return await this.databaseService.user.delete({
      where: { id },
    });
  }

  async findByDiscordId(discordId: string) {
    return await this.databaseService.user.findUnique({
      where: { discordId },
    });
  }

  async updateRole(id: string, role: string) {
    const user = await this.findOne(id);
    
    // Convertir string de roles a array, agregar el rol si no existe, y convertir de vuelta a string
    const rolesArray = user.roles ? user.roles.split(',').filter(r => r.trim() !== '') : [];
    const updatedRolesArray = rolesArray.includes(role) 
      ? rolesArray 
      : [...rolesArray, role];
    
    return await this.databaseService.user.update({
      where: { id },
      data: { roles: updatedRolesArray.join(',') },
    });
  }

  async toggleActive(id: string) {
    // Como no existe el campo isActive en el schema, 
    // podemos usar el string de roles para manejar el estado activo
    const user = await this.findOne(id);
    const rolesArray = user.roles ? user.roles.split(',').filter(r => r.trim() !== '') : [];
    const isCurrentlyActive = !rolesArray.includes('INACTIVE');
    
    const updatedRolesArray = isCurrentlyActive
      ? [...rolesArray, 'INACTIVE']
      : rolesArray.filter(role => role !== 'INACTIVE');
    
    return await this.databaseService.user.update({
      where: { id },
      data: { roles: updatedRolesArray.join(',') },
    });
  }

  async getStaffUsers() {
    // Definir los rangos de staff específicos usando las constantes
    const staffRoles = [
      USER_ROLES.ADMIN,
      USER_ROLES.STAFF_MANAGER,
      USER_ROLES.HEAD_MOD,
      USER_ROLES.MOD_PLUS,
      USER_ROLES.MOD,
      USER_ROLES.JUNIOR,
      USER_ROLES.TRIAL,
      USER_ROLES.SOPORTE
    ];
    
    const users = await this.databaseService.user.findMany({
      select: {
        id: true,
        discordId: true,
        username: true,
        avatar: true,
        roles: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Filtrar usuarios que tienen al menos un rol de staff
    const staffUsers = users.filter(user => {
      if (!user.roles) return false;
      const userRoles = user.roles.split(',').map(role => role.trim());
      return userRoles.some(role => staffRoles.includes(role as any));
    });

    // Organizar usuarios por rol (jerarquía de mayor a menor) usando las constantes
    const roleHierarchy = [
      { id: 'admin', name: 'Admin', roles: [USER_ROLES.ADMIN] },
      { id: 'staff_manager', name: 'Staff Manager', roles: [USER_ROLES.STAFF_MANAGER] },
      { id: 'head_mod', name: 'Head Mod', roles: [USER_ROLES.HEAD_MOD] },
      { id: 'mod_plus', name: 'Mod+', roles: [USER_ROLES.MOD_PLUS] },
      { id: 'mod', name: 'Mod', roles: [USER_ROLES.MOD] },
      { id: 'junior_mod', name: 'Junior Mod', roles: [USER_ROLES.JUNIOR] },
      { id: 'trial_mod', name: 'Trial Mod', roles: [USER_ROLES.TRIAL] },
      { id: 'soporte', name: 'Soporte', roles: [USER_ROLES.SOPORTE] }
    ];

    const organizedStaff = roleHierarchy.map(rank => {
      const usersInRank = staffUsers.filter(user => {
        const userRoles = user.roles.split(',').map(role => role.trim());
        return rank.roles.some(rankRole => userRoles.includes(rankRole as any));
      });

      return {
        ...rank,
        users: usersInRank.map(user => ({
          id: user.id,
          username: user.username,
          avatar: user.avatar,
          discordId: user.discordId
        }))
      };
    }).filter(rank => rank.users.length > 0); // Solo incluir rangos que tienen usuarios

    return organizedStaff;
  }

  async getCurrentUserRoles(userId: string) {
    const user = await this.databaseService.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        roles: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    // Convertir roles de string a array
    const rolesArray = user.roles ? user.roles.split(',').filter(role => role.trim() !== '') : [];

    return {
      userId: user.id,
      roles: rolesArray,
      lastUpdated: user.updatedAt,
    };
  }

  // Versión ligera para sincronización: usa updatedAt como versión/ETag
  async getCurrentUserRolesVersion(userId: string) {
    const user = await this.databaseService.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return {
      userId: user.id,
      version: user.updatedAt?.toISOString() || new Date(0).toISOString(),
      lastUpdated: user.updatedAt,
    };
  }

  async testChangeUserRoles(userId: string, roles: string) {
    try {
      const user = await this.databaseService.user.findUnique({
        where: { id: userId },
        select: { id: true, username: true },
      });

      if (!user) {
        throw new NotFoundException('Usuario no encontrado');
      }

      // Obtener roles anteriores para evaluar si era staff
      const previous = await this.databaseService.user.findUnique({
        where: { id: userId },
        select: { roles: true },
      });

      const previousRolesArray = (previous?.roles || '')
        .split(',')
        .map(r => r.trim())
        .filter(r => r);

      const staffRoles = [
        USER_ROLES.ADMIN,
        USER_ROLES.DEV,
        USER_ROLES.STAFF_MANAGER,
        USER_ROLES.HEAD_MOD,
        USER_ROLES.MOD_PLUS,
        USER_ROLES.MOD,
        USER_ROLES.JUNIOR,
        USER_ROLES.TRIAL,
        USER_ROLES.SOPORTE,
        USER_ROLES.STAFF,
      ];
      const wasStaff = previousRolesArray.some(r => staffRoles.includes(r as any));

      // Actualizar roles en la base de datos
      await this.databaseService.user.update({
        where: { id: userId },
        data: { roles: roles },
      });

      // Publicar cambio de roles por SSE
      const newRolesArray = roles.split(',').map(r => r.trim()).filter(r => r);
      // Elegir el rol principal según jerarquía
      const newMainRole = ROLE_HIERARCHY.find(r => newRolesArray.includes(r)) || USER_ROLES.USER;
      this.roleEvents.publishRoleChange(userId, {
        internalRole: newMainRole,
        roles: newRolesArray,
        source: 'manual_test',
      });

      const isStaffNow = newRolesArray.some(r => staffRoles.includes(r as any));
      if (wasStaff && !isStaffNow) {
        this.sessionInvalidation.invalidateUserSessions(userId, 'role_loss');
      }

      return {
        success: true,
        message: 'Roles actualizados exitosamente',
        userId: user.id,
        newRoles: roles,
      };
    } catch (error) {
      return {
        success: false,
        message: `Error al actualizar roles: ${error.message}`,
        userId: userId,
        newRoles: null,
      };
    }
  }
}
