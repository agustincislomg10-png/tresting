import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export interface DiscordEmbed {
  title?: string;
  description?: string;
  color?: number;
  fields?: Array<{
    name: string;
    value: string;
    inline?: boolean;
  }>;
  footer?: {
    text: string;
    icon_url?: string;
  };
  timestamp?: string;
  author?: {
    name: string;
    icon_url?: string;
  };
  thumbnail?: {
    url: string;
  };
  image?: {
    url: string;
  };
}

export interface DiscordWebhookPayload {
  content?: string;
  username?: string;
  avatar_url?: string;
  embeds?: DiscordEmbed[];
}

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(private configService: ConfigService) {}

  private getWebhookUrl(type: 'applications' | 'tickets' | 'moderation' | 'general' | 'posts'): string | undefined {
    const webhookUrls = {
      applications: this.configService.get<string>('DISCORD_WEBHOOK_APPLICATIONS'),
      tickets: this.configService.get<string>('DISCORD_WEBHOOK_TICKETS'),
      moderation: this.configService.get<string>('DISCORD_WEBHOOK_MODERATION'),
      general: this.configService.get<string>('DISCORD_WEBHOOK_GENERAL'),
      posts: this.configService.get<string>('DISCORD_WEBHOOK_POSTS'),
    };

    return webhookUrls[type];
  }

  private async sendWebhook(
    type: 'applications' | 'tickets' | 'moderation' | 'general' | 'posts',
    payload: DiscordWebhookPayload,
  ): Promise<void> {
    const webhookUrl = this.getWebhookUrl(type);

    if (!webhookUrl) {
      this.logger.warn(`Webhook URL for ${type} not configured`);
      return;
    }

    try {
      await axios.post(webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      this.logger.log(`Webhook sent successfully to ${type}`);
    } catch (error) {
      this.logger.error(`Failed to send webhook to ${type}:`, error.message);
    }
  }

  /**
   * Notificación de nuevo posteo
   * Embed editable a través de plantilla en src/webhooks/templates/post-embed.ts
   */
  async notifyNewPost(title: string, postUrl: string, imageUrl?: string): Promise<void> {
    // Cargar builder de plantilla (y permitir editar diseño)
    // Con moduleResolution 'nodenext' los imports relativos necesitan extensión .js
    const { buildPostEmbed } = await import('./templates/post-embed.js');

    const embed = buildPostEmbed({ title, postUrl, imageUrl });

    await this.sendWebhook('posts', {
      username: 'Florus Posts',
      embeds: [embed],
    });
  }

  // Notificaciones de aplicaciones
  async notifyNewApplication(
    applicationType: 'staff' | 'media' | 'ban_appeal',
    applicantName: string,
    applicantId: string,
    applicationId: string,
  ): Promise<void> {
    const typeLabels = {
      staff: 'Staff',
      media: 'Media Team',
      ban_appeal: 'Ban Appeal',
    };

    const colors = {
      staff: 0x3498db, // Azul
      media: 0x9b59b6, // Púrpura
      ban_appeal: 0xe74c3c, // Rojo
    };

    const embed: DiscordEmbed = {
      title: `Nueva Aplicación - ${typeLabels[applicationType]}`,
      description: `Se ha recibido una nueva aplicación de ${typeLabels[applicationType].toLowerCase()}`,
      color: colors[applicationType],
      fields: [
        {
          name: 'Solicitante',
          value: applicantName,
          inline: true,
        },
        {
          name: 'ID de Usuario',
          value: applicantId,
          inline: true,
        },
        {
          name: 'ID de Aplicación',
          value: applicationId,
          inline: true,
        },
      ],
      timestamp: new Date().toISOString(),
      footer: {
        text: 'Florus Network - Sistema de Aplicaciones',
      },
    };

    await this.sendWebhook('applications', {
      username: 'Florus Applications',
      embeds: [embed],
    });
  }

  async notifyApplicationReviewed(
    applicationType: 'staff' | 'media' | 'ban_appeal',
    applicantName: string,
    status: 'approved' | 'rejected',
    reviewerName: string,
    applicationId: string,
  ): Promise<void> {
    const typeLabels = {
      staff: 'Staff',
      media: 'Media Team',
      ban_appeal: 'Ban Appeal',
    };

    const statusColors = {
      approved: 0x2ecc71, // Verde
      rejected: 0xe74c3c, // Rojo
    };

    const statusLabels = {
      approved: 'Aprobada',
      rejected: 'Rechazada',
    };

    const embed: DiscordEmbed = {
      title: `Aplicación ${statusLabels[status]} - ${typeLabels[applicationType]}`,
      description: `Una aplicación de ${typeLabels[applicationType].toLowerCase()} ha sido ${statusLabels[status].toLowerCase()}`,
      color: statusColors[status],
      fields: [
        {
          name: 'Solicitante',
          value: applicantName,
          inline: true,
        },
        {
          name: 'Estado',
          value: statusLabels[status],
          inline: true,
        },
        {
          name: 'Revisado por',
          value: reviewerName,
          inline: true,
        },
        {
          name: 'ID de Aplicación',
          value: applicationId,
          inline: false,
        },
      ],
      timestamp: new Date().toISOString(),
      footer: {
        text: 'Florus Network - Sistema de Aplicaciones',
      },
    };

    await this.sendWebhook('applications', {
      username: 'Florus Applications',
      embeds: [embed],
    });
  }

  // Notificaciones de tickets
  async notifyNewTicket(
    ticketId: string,
    title: string,
    category: string,
    priority: string,
    authorName: string,
  ): Promise<void> {
    const priorityColors = {
      low: 0x95a5a6, // Gris
      medium: 0xf39c12, // Naranja
      high: 0xe74c3c, // Rojo
      urgent: 0x8e44ad, // Púrpura oscuro
    };

    const embed: DiscordEmbed = {
      title: 'Nuevo Ticket Creado',
      description: title,
      color: priorityColors[priority.toLowerCase()] || 0x3498db,
      fields: [
        {
          name: 'ID del Ticket',
          value: ticketId,
          inline: true,
        },
        {
          name: 'Categoría',
          value: category,
          inline: true,
        },
        {
          name: 'Prioridad',
          value: priority.toUpperCase(),
          inline: true,
        },
        {
          name: 'Creado por',
          value: authorName,
          inline: false,
        },
      ],
      timestamp: new Date().toISOString(),
      footer: {
        text: 'Florus Network - Sistema de Tickets',
      },
    };

    await this.sendWebhook('tickets', {
      username: 'Florus Tickets',
      embeds: [embed],
    });
  }

  async notifyTicketStatusChange(
    ticketId: string,
    title: string,
    oldStatus: string,
    newStatus: string,
    updatedBy: string,
  ): Promise<void> {
    const statusColors = {
      open: 0x3498db, // Azul
      in_progress: 0xf39c12, // Naranja
      resolved: 0x2ecc71, // Verde
      closed: 0x95a5a6, // Gris
    };

    const embed: DiscordEmbed = {
      title: 'Estado de Ticket Actualizado',
      description: title,
      color: statusColors[newStatus.toLowerCase()] || 0x3498db,
      fields: [
        {
          name: 'ID del Ticket',
          value: ticketId,
          inline: true,
        },
        {
          name: 'Estado Anterior',
          value: oldStatus,
          inline: true,
        },
        {
          name: 'Nuevo Estado',
          value: newStatus,
          inline: true,
        },
        {
          name: 'Actualizado por',
          value: updatedBy,
          inline: false,
        },
      ],
      timestamp: new Date().toISOString(),
      footer: {
        text: 'Florus Network - Sistema de Tickets',
      },
    };

    await this.sendWebhook('tickets', {
      username: 'Florus Tickets',
      embeds: [embed],
    });
  }

  // Notificaciones de moderación
  async notifyPostModeration(
    action: 'locked' | 'unlocked' | 'pinned' | 'unpinned' | 'deleted',
    postTitle: string,
    postId: string,
    moderatorName: string,
    reason?: string,
  ): Promise<void> {
    const actionColors = {
      locked: 0xe74c3c, // Rojo
      unlocked: 0x2ecc71, // Verde
      pinned: 0xf39c12, // Naranja
      unpinned: 0x95a5a6, // Gris
      deleted: 0x8e44ad, // Púrpura
    };

    const actionLabels = {
      locked: 'Bloqueado',
      unlocked: 'Desbloqueado',
      pinned: 'Fijado',
      unpinned: 'Desfijado',
      deleted: 'Eliminado',
    };

    const fields = [
      {
        name: 'Post',
        value: postTitle,
        inline: false,
      },
      {
        name: 'ID del Post',
        value: postId,
        inline: true,
      },
      {
        name: 'Acción',
        value: actionLabels[action],
        inline: true,
      },
      {
        name: 'Moderador',
        value: moderatorName,
        inline: true,
      },
    ];

    if (reason) {
      fields.push({
        name: 'Razón',
        value: reason,
        inline: false,
      });
    }

    const embed: DiscordEmbed = {
      title: 'Acción de Moderación - Post',
      description: `Un post ha sido ${actionLabels[action].toLowerCase()}`,
      color: actionColors[action],
      fields,
      timestamp: new Date().toISOString(),
      footer: {
        text: 'Florus Network - Sistema de Moderación',
      },
    };

    await this.sendWebhook('moderation', {
      username: 'Florus Moderation',
      embeds: [embed],
    });
  }

  // Notificaciones generales
  async notifyUserRegistration(username: string, userId: string): Promise<void> {
    const embed: DiscordEmbed = {
      title: 'Nuevo Usuario Registrado',
      description: `Un nuevo usuario se ha unido a Florus Network`,
      color: 0x2ecc71, // Verde
      fields: [
        {
          name: 'Usuario',
          value: username,
          inline: true,
        },
        {
          name: 'ID de Usuario',
          value: userId,
          inline: true,
        },
      ],
      timestamp: new Date().toISOString(),
      footer: {
        text: 'Florus Network - Sistema de Usuarios',
      },
    };

    await this.sendWebhook('general', {
      username: 'Florus Network',
      embeds: [embed],
    });
  }

  // Método genérico para enviar webhooks personalizados
  async sendCustomWebhook(
    type: 'applications' | 'tickets' | 'moderation' | 'general' | 'posts',
    payload: DiscordWebhookPayload,
  ): Promise<void> {
    await this.sendWebhook(type, payload);
  }
}
