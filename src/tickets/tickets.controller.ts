import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiBearerAuth, 
  ApiParam,
  ApiQuery,
  ApiBody 
} from '@nestjs/swagger';
import { TicketsService } from './tickets.service';
import { 
  CreateTicketDto, 
  CreateCommentDto, 
  UpdateTicketStatusDto, 
  AssignTicketDto,
  TicketStatus 
} from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';

@ApiTags('tickets')
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  // Crear ticket
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Crear nuevo ticket',
    description: 'Crea un nuevo ticket de soporte'
  })
  @ApiResponse({ status: 201, description: 'Ticket creado exitosamente' })
  @ApiResponse({ status: 401, description: 'No autorizado' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiBody({ type: CreateTicketDto })
  async create(@Body() createTicketDto: CreateTicketDto, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    return await this.ticketsService.create(userId, createTicketDto);
  }

  // Obtener todos los tickets (con filtros)
  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(@Query() query: any, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    const userRole = req.user.roles;
    const isStaff = ['ADMIN', 'MODERATOR', 'STAFF'].includes(userRole);
    
    return await this.ticketsService.findAll(isStaff ? undefined : userId, query.status, query.category);
  }

  // Obtener mis tickets
  @Get('my')
  @UseGuards(JwtAuthGuard)
  async findMyTickets(@Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    return await this.ticketsService.findUserTickets(userId);
  }

  // Obtener estadísticas (solo staff)
  @Get('stats')
  @UseGuards(JwtAuthGuard)
  async getStats() {
    return await this.ticketsService.getTicketStats();
  }

  // Obtener ticket por ID
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    const userRole = req.user.roles;
    const isStaff = ['ADMIN', 'MODERATOR', 'STAFF'].includes(userRole);
    
    return await this.ticketsService.findOne(id, userId, isStaff);
  }

  // Actualizar ticket
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(@Param('id') id: string, @Body() updateTicketDto: UpdateTicketDto, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    const userRole = req.user.roles;
    const isStaff = ['ADMIN', 'MODERATOR', 'STAFF'].includes(userRole);
    
    return await this.ticketsService.update(id, updateTicketDto, userId, isStaff);
  }

  // Eliminar ticket (solo staff)
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    const userRole = req.user.roles;
    const isStaff = ['ADMIN', 'MODERATOR', 'STAFF'].includes(userRole);
    
    return await this.ticketsService.remove(id);
  }

  // Actualizar estado del ticket (solo staff)
  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  async updateStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateTicketStatusDto,
  ) {
    return await this.ticketsService.updateStatus(id, updateStatusDto);
  }

  // Asignar ticket (solo staff)
  @Patch(':id/assign')
  @UseGuards(JwtAuthGuard)
  async assignTicket(
    @Param('id') id: string,
    @Body() assignTicketDto: AssignTicketDto,
  ) {
    return await this.ticketsService.assignTicket(id, assignTicketDto);
  }

  // Agregar comentario
  @Post(':id/comments')
  @UseGuards(JwtAuthGuard)
  async addComment(@Param('id') id: string, @Body() createCommentDto: CreateCommentDto, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    const userRole = req.user.roles;
    const isStaff = ['ADMIN', 'MODERATOR', 'STAFF'].includes(userRole);
    return await this.ticketsService.addComment(id, userId, createCommentDto, isStaff);
  }

  // Obtener comentarios del ticket
  @Get(':id/comments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Obtener comentarios del ticket',
    description: 'Retorna todos los comentarios de un ticket específico'
  })
  @ApiParam({ name: 'id', description: 'ID del ticket' })
  @ApiResponse({ status: 200, description: 'Comentarios obtenidos exitosamente' })
  @ApiResponse({ status: 401, description: 'No autorizado' })
  @ApiResponse({ status: 404, description: 'Ticket no encontrado' })
  async getComments(@Param('id') ticketId: string, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    const userRole = req.user.roles;
    const isStaff = ['ADMIN', 'MODERATOR', 'STAFF'].includes(userRole);
    
    return await this.ticketsService.getComments(ticketId, userId, isStaff);
  }
}
