import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service';
import { DiscordBotService } from '../discord/discord-bot.service';
import { USER_ROLES, ROLE_PERMISSIONS } from '../common/constants/app.constants';
import { mapDiscordRolesToInternalRole } from '../common/utils/roles.utils';
import axios from 'axios';

interface DiscordUser {
  discordId: string;
  username: string;
  email: string;
  avatar: string;
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private databaseService: DatabaseService,
    private jwtService: JwtService,
    private discordBotService: DiscordBotService,
    private readonly configService: ConfigService,
  ) {}

  async validateDiscordUser(discordUser: DiscordUser) {
    const { discordId, username, avatar } = discordUser;

    // Sincronizar roles de Discord
    const discordRoles = await this.syncDiscordRoles(discordId);
    const mappedRole = this.mapDiscordRolesToInternalRole(discordRoles);

    let user = await this.databaseService.user.findUnique({
      where: { discordId },
    });

    if (!user) {
      user = await this.databaseService.user.create({
        data: {
          discordId,
          username,
          avatar,
          roles: mappedRole,
        },
      });
    } else {
      // Actualizar información del usuario y roles
      user = await this.databaseService.user.update({
        where: { id: user.id },
        data: {
          username,
          avatar,
          roles: mappedRole,
        },
      });
    }

    return user;
  }

  private async syncDiscordRoles(discordId: string): Promise<string[]> {
    try {
      if (!this.discordBotService.isReady()) {
        console.warn('Discord bot no está listo, usando rol por defecto');
        return [];
      }
      
      return await this.discordBotService.getUserRoles(discordId);
    } catch (error) {
      console.error(`Error al sincronizar roles de Discord para ${discordId}:`, error);
      return [];
    }
  }

  private mapDiscordRolesToInternalRole(discordRoles: string[]): string {
    return mapDiscordRolesToInternalRole(discordRoles);
  }

  async validateUser(userId: string) {
    return await this.databaseService.user.findUnique({
      where: { id: userId },
    });
  }

  async loginWithCode(code: string) {
    try {
      // Verificar variables de entorno
      const clientId = this.configService.get<string>('DISCORD_CLIENT_ID');
      const clientSecret = this.configService.get<string>('DISCORD_CLIENT_SECRET');
      const redirectUri = this.configService.get<string>('DISCORD_REDIRECT_URI');

      if (!clientId || !clientSecret) {
        throw new Error('Discord client ID o client secret no configurados');
      }
      if (!redirectUri) {
        throw new Error('DISCORD_REDIRECT_URI no configurado');
      }

      // Intercambiar código por token de acceso
      const params = new URLSearchParams();
      params.append('client_id', clientId);
      params.append('client_secret', clientSecret);
      params.append('grant_type', 'authorization_code');
      params.append('code', code);
      params.append('redirect_uri', redirectUri);

      const tokenResponse = await axios.post('https://discord.com/api/oauth2/token', 
        params,
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      const { access_token } = tokenResponse.data;

      // Obtener información del usuario de Discord
      const userResponse = await axios.get('https://discord.com/api/users/@me', {
        headers: {
          Authorization: `Bearer ${access_token}`,
        },
      });

      const discordUserData = userResponse.data;

      // Crear objeto DiscordUser
      const discordUser: DiscordUser = {
        discordId: discordUserData.id,
        username: discordUserData.username,
        email: discordUserData.email,
        avatar: discordUserData.avatar,
        accessToken: access_token,
        refreshToken: tokenResponse.data.refresh_token,
      };

      // Validar y crear/actualizar usuario
      const user = await this.validateDiscordUser(discordUser);

      // Generar JWT
      return this.login(user);
    } catch (error) {
      console.error('Error en loginWithCode:', error.response?.data || error.message);
      throw new UnauthorizedException('Error al autenticar con Discord');
    }
  }

  async login(user: any) {
    const payload = { username: user.username, sub: user.id };
    // Obtener nickname dentro del servidor y roles de Discord
    let serverNickname = user.username;
    let discordRoles: string[] = [];
    try {
      if (this.discordBotService.isReady() && user.discordId) {
        const member = await this.discordBotService.getMember(user.discordId);
        serverNickname = member?.displayName || user.username;
        discordRoles = member?.roles?.cache
          ? member.roles.cache.map((r: any) => r.name).filter((n: string) => n !== '@everyone')
          : [];
      }
    } catch (_) {
      // Ignorar errores de Discord y continuar
    }
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        discordId: user.discordId,
        username: user.username,
        avatar: user.avatar,
        roles: [user.roles], // Convertir a array para compatibilidad con frontend
        permissions: ROLE_PERMISSIONS[user.roles] || [],
        serverNickname,
        discordRoles,
        createdAt: user.createdAt?.toISOString() || new Date().toISOString(),
      },
    };
  }

  async getUserById(id: string) {
    let user = await this.databaseService.user.findUnique({
      where: { id },
      select: {
        id: true,
        discordId: true,
        username: true,
        avatar: true,
        roles: true,
        createdAt: true,
      },
    });

    if (!user) return null;

    // Sincronizar roles de Discord automáticamente
    let updatedRoles = user.roles;
    try {
      if (this.discordBotService.isReady() && user.discordId) {
        const discordRoles = await this.syncDiscordRoles(user.discordId);
        const mappedRole = this.mapDiscordRolesToInternalRole(discordRoles);
        
        // Solo actualizar si el rol ha cambiado
        if (mappedRole !== user.roles) {
          user = await this.databaseService.user.update({
            where: { id: user.id },
            data: { roles: mappedRole },
          });
          updatedRoles = mappedRole;
        }
      }
    } catch (error) {
      console.error(`Error al sincronizar roles para usuario ${id}:`, error);
    }

    // Obtener nickname dentro del servidor y roles de Discord
    let serverNickname = user.username;
    let discordRoles: string[] = [];
    try {
      if (this.discordBotService.isReady() && user.discordId) {
        const member = await this.discordBotService.getMember(user.discordId);
        serverNickname = member?.displayName || user.username;
        discordRoles = member?.roles?.cache
          ? member.roles.cache.map((r: any) => r.name).filter((n: string) => n !== '@everyone')
          : [];
      }
    } catch (_) {
      // Ignorar errores de Discord y continuar
    }

    return {
      ...user,
      roles: [updatedRoles], // Convertir a array para compatibilidad con frontend
      permissions: ROLE_PERMISSIONS[updatedRoles] || [],
      serverNickname,
      discordRoles,
      createdAt: user.createdAt.toISOString(),
    };
  }

  async testRoleSync(discordId: string) {
    try {
      const discordRoles = await this.syncDiscordRoles(discordId);
      const mappedRole = this.mapDiscordRolesToInternalRole(discordRoles);
      
      return {
        discordId,
        discordRoles,
        mappedRole,
        message: 'Sincronización de roles completada exitosamente'
      };
    } catch (error) {
      return {
        discordId,
        discordRoles: [],
        mappedRole: USER_ROLES.USER,
        message: `Error en la sincronización: ${error.message}`
      };
    }
  }

  async forceSyncUserRoles(userId: string) {
    try {
      const user = await this.databaseService.user.findUnique({
        where: { id: userId },
        select: { discordId: true, username: true }
      });

      if (!user || !user.discordId) {
        return {
          success: false,
          message: 'Usuario no encontrado o no tiene Discord ID'
        };
      }

      const discordRoles = await this.syncDiscordRoles(user.discordId);
      const mappedRole = this.mapDiscordRolesToInternalRole(discordRoles);

      await this.databaseService.user.update({
        where: { id: userId },
        data: { roles: mappedRole }
      });

      return {
        success: true,
        username: user.username,
        discordRoles,
        newRole: mappedRole,
        message: 'Roles sincronizados exitosamente'
      };
    } catch (error) {
      return {
        success: false,
        message: `Error al sincronizar roles: ${error.message}`
      };
    }
  }
}
