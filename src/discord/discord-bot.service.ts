import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client, GatewayIntentBits, ActivityType } from 'discord.js';
import { AppLoggerService } from '../common/services/logger.service';
import { UsersService } from '../users/users.service';
import { mapDiscordRolesToInternalRole } from '../common/utils/roles.utils';
import { RoleEventsService } from '../realtime/role-events.service';
import { SessionInvalidationService } from '../realtime/session-invalidation.service';

@Injectable()
export class DiscordBotService implements OnModuleInit, OnModuleDestroy {
  private client: Client;
  private readonly botToken: string;
  private readonly guildId: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: AppLoggerService,
    private readonly usersService: UsersService,
    private readonly roleEvents: RoleEventsService,
    private readonly sessionInvalidation: SessionInvalidationService,
  ) {
    this.botToken = this.configService.get<string>('DISCORD_BOT_TOKEN') || '';
    this.guildId = this.configService.get<string>('DISCORD_GUILD_ID') || '';
    
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
      ],
    });

    this.setupEventListeners();
  }

  async onModuleInit() {
    if (!this.botToken) {
      this.logger.logDiscord('⚠️ DISCORD_BOT_TOKEN no está configurado. El bot no se iniciará.');
      return;
    }

    try {
      this.logger.logDiscord('🤖 Iniciando bot de Discord...');
      this.logger.logDiscord(`🔑 Token configurado: ${this.botToken.substring(0, 20)}...`);
      await this.client.login(this.botToken);
    } catch (error) {
      this.logger.logDiscord(`❌ Error al iniciar el bot de Discord: ${error.message}`);
      this.logger.logDiscord('💡 Verifica que el token sea válido y que el bot tenga los permisos necesarios');
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      this.logger.logDiscord('🔌 Desconectando bot de Discord...');
      await this.client.destroy();
    }
  }

  private setupEventListeners() {
    this.client.once('ready', () => {
      this.logger.logDiscord(`✅ Bot de Discord conectado como ${this.client.user?.tag}`);
      this.logger.logDiscord(`🏠 Conectado al servidor: ${this.client.guilds.cache.size} guild(s)`);
      
      // Establecer actividad del bot
      this.client.user?.setActivity('Florus Network', { 
        type: ActivityType.Watching 
      });
    });

    this.client.on('error', (error) => {
      this.logger.logDiscord(`❌ Error del bot de Discord: ${error.message}`);
    });

    this.client.on('warn', (warning) => {
      this.logger.logDiscord(`⚠️ Advertencia del bot de Discord: ${warning}`);
    });

    this.client.on('disconnect', () => {
      this.logger.logDiscord('🔌 Bot de Discord desconectado');
    });

    this.client.on('reconnecting', () => {
      this.logger.logDiscord('🔄 Bot de Discord reconectando...');
    });

    // Escuchar cambios de roles en tiempo real y sincronizar con la web
    this.client.on('guildMemberUpdate', async (_oldMember, newMember) => {
      try {
        const roleNames = newMember.roles.cache.map((r) => r.name).filter((n) => n && n !== '@everyone');
        const newInternalRole = mapDiscordRolesToInternalRole(roleNames);

        const user = await this.usersService.findByDiscordId(newMember.id);
        if (!user) {
          return; // miembro no vinculado a cuenta web
        }

        const currentRole = user.roles || 'USER';
        if (currentRole !== newInternalRole) {
          await this.usersService.setMainRole(user.id, newInternalRole);
          this.roleEvents.publishRoleChange(user.id, {
            discordId: newMember.id,
            roles: roleNames,
            internalRole: newInternalRole,
          });
          // Si el usuario pierde todos los roles de staff, invalidar su sesión
          const staffRoles = [
            'ADMIN', 'DEV', 'STAFF MANAGER', 'HEAD MOD', 'MOD+', 'MOD', 'JUNIOR', 'TRIAL', 'SOPORTE', 'STAFF'
          ];
          const wasStaff = staffRoles.includes(currentRole);
          const isStaffNow = staffRoles.includes(newInternalRole);
          if (wasStaff && !isStaffNow) {
            this.sessionInvalidation.invalidateUserSessions(user.id, 'role_loss');
            this.logger.logDiscord(`🚫 Sesión invalidada para ${newMember.id} por pérdida de rol de staff`);
          }
          this.logger.logDiscord(`🔁 Rol actualizado para ${newMember.id}: ${currentRole} → ${newInternalRole}`);
        }
      } catch (error) {
        this.logger.logDiscord(`❌ Error al manejar guildMemberUpdate: ${error instanceof Error ? error.message : String(error)}`);
      }
    });
  }

  // Métodos públicos para interactuar con el bot
  getClient(): Client {
    return this.client;
  }

  isReady(): boolean {
    return this.client.isReady();
  }

  async getGuild() {
    if (!this.guildId) {
      throw new Error('DISCORD_GUILD_ID no está configurado');
    }
    return await this.client.guilds.fetch(this.guildId);
  }

  async getMember(userId: string) {
    const guild = await this.getGuild();
    return await guild.members.fetch(userId);
  }

  async getUserRoles(userId: string): Promise<string[]> {
    try {
      const member = await this.getMember(userId);
      return member.roles.cache.map(role => role.name).filter(name => name !== '@everyone');
    } catch (error) {
      this.logger.logDiscord(`Error al obtener roles del usuario ${userId}: ${error.message}`);
      return [];
    }
  }

  async syncUserRoles(userId: string): Promise<string[]> {
    try {
      const roles = await this.getUserRoles(userId);
      this.logger.logDiscord(`🔄 Roles sincronizados para usuario ${userId}: ${roles.join(', ')}`);
      return roles;
    } catch (error) {
      this.logger.logDiscord(`Error al sincronizar roles del usuario ${userId}: ${error.message}`);
      return [];
    }
  }
}