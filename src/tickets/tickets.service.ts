import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { 
  CreateTicketDto, 
  CreateCommentDto, 
  UpdateTicketStatusDto, 
  AssignTicketDto,
  TicketStatus 
} from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';

@Injectable()
export class TicketsService {
  constructor(private databaseService: DatabaseService) {}

  // Crear ticket
  async create(userId: string, createTicketDto: CreateTicketDto) {
    return await this.databaseService.ticket.create({
      data: {
        ...createTicketDto,
        userId,
        status: TicketStatus.OPEN,
      },
      include: {
         user: {
           select: {
             id: true,
             username: true,
             avatar: true,
           },
         },
       },
    });
  }

  // Obtener todos los tickets (con filtros)
  async findAll(userId?: string, status?: TicketStatus, category?: string) {
    const where: any = {};
    
    if (userId) where.userId = userId;
    if (status) where.status = status;
    if (category) where.category = category;

    return await this.databaseService.ticket.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        assignee: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        _count: {
          select: {
            comments: true,
          },
        },
      },
      orderBy: [
        { priority: 'desc' },
        { createdAt: 'desc' },
      ],
    });
  }

  // Obtener tickets del usuario
  async findUserTickets(userId: string) {
    return await this.databaseService.ticket.findMany({
      where: { userId },
      include: {
        assignee: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        _count: {
          select: {
            comments: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Obtener ticket por ID
  async findOne(id: string, userId?: string, isStaff: boolean = false) {
    const ticket = await this.databaseService.ticket.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        assignee: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        comments: {
          where: isStaff ? {} : { isInternal: false },
          include: {
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket con ID ${id} no encontrado`);
    }

    // Verificar permisos si no es staff
    if (!isStaff && userId && ticket.userId !== userId) {
      throw new ForbiddenException('No tienes permisos para ver este ticket');
    }

    return ticket;
  }

  // Actualizar ticket
  async update(id: string, updateTicketDto: UpdateTicketDto, userId?: string, isStaff: boolean = false) {
    const ticket = await this.findOne(id, userId, isStaff);

    // Solo el propietario o staff pueden actualizar
    if (!isStaff && ticket.userId !== userId) {
      throw new ForbiddenException('No tienes permisos para actualizar este ticket');
    }

    return await this.databaseService.ticket.update({
      where: { id },
      data: updateTicketDto,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        assignee: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
      },
    });
  }

  // Eliminar ticket (solo staff)
  async remove(id: string) {
    const ticket = await this.findOne(id, undefined, true);
    
    return await this.databaseService.ticket.delete({
      where: { id },
    });
  }

  // Actualizar estado del ticket (solo staff)
  async updateStatus(id: string, updateStatusDto: UpdateTicketStatusDto) {
    const ticket = await this.findOne(id, undefined, true);
    
    const updateData: any = {
      status: updateStatusDto.status,
    };

    if (updateStatusDto.assignedTo) {
      updateData.assignedTo = updateStatusDto.assignedTo;
    }

    if (updateStatusDto.status === TicketStatus.CLOSED || updateStatusDto.status === TicketStatus.RESOLVED) {
      updateData.closedAt = new Date();
    }

    return await this.databaseService.ticket.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        assignee: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
      },
    });
  }

  // Asignar ticket (solo staff)
  async assignTicket(id: string, assignTicketDto: AssignTicketDto) {
    const ticket = await this.findOne(id, undefined, true);
    
    return await this.databaseService.ticket.update({
      where: { id },
      data: {
        assignedTo: assignTicketDto.assignedTo,
        status: TicketStatus.IN_PROGRESS,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        assignee: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
      },
    });
  }

  // Agregar comentario
  async addComment(ticketId: string, userId: string, createCommentDto: CreateCommentDto, isStaff: boolean = false) {
    const ticket = await this.findOne(ticketId, userId, isStaff);

    // Verificar permisos para comentarios internos
    if (createCommentDto.isInternal && !isStaff) {
      throw new ForbiddenException('Solo el staff puede crear comentarios internos');
    }

    return await this.databaseService.ticketComment.create({
      data: {
        ...createCommentDto,
        ticketId,
        authorId: userId,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
      },
    });
  }

  // Obtener comentarios del ticket
  async getComments(ticketId: string, userId?: string, isStaff: boolean = false) {
    const ticket = await this.findOne(ticketId, userId, isStaff);

    return await this.databaseService.ticketComment.findMany({
      where: {
        ticketId,
        ...(isStaff ? {} : { isInternal: false }),
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  // Estadísticas de tickets (solo staff)
  async getTicketStats() {
    const [total, open, inProgress, resolved, closed] = await Promise.all([
      this.databaseService.ticket.count(),
      this.databaseService.ticket.count({ where: { status: TicketStatus.OPEN } }),
      this.databaseService.ticket.count({ where: { status: TicketStatus.IN_PROGRESS } }),
      this.databaseService.ticket.count({ where: { status: TicketStatus.RESOLVED } }),
      this.databaseService.ticket.count({ where: { status: TicketStatus.CLOSED } }),
    ]);

    return {
      total,
      open,
      inProgress,
      resolved,
      closed,
    };
  }
}
