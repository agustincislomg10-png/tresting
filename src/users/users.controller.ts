import { Controller, Get, Post, Body, Patch, Param, Delete, Query, Res, Req, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiParam,
  ApiBody,
  ApiQuery,
  ApiBearerAuth 
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard, Roles, UserRole } from '../common/guards/roles.guard';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.DEV)
  @ApiBearerAuth('JWT-auth')
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.DEV, UserRole.STAFF_MANAGER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Obtener todos los usuarios',
    description: 'Retorna una lista de todos los usuarios registrados'
  })
  @ApiResponse({ status: 200, description: 'Lista de usuarios obtenida exitosamente' })
  findAll() {
    return this.usersService.findAll();
  }

  @Get('search')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Buscar usuarios',
    description: 'Busca usuarios por nombre de usuario'
  })
  @ApiQuery({ name: 'q', description: 'Término de búsqueda', required: true })
  @ApiQuery({ name: 'limit', description: 'Límite de resultados', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Usuarios encontrados' })
  search(@Query('q') query: string, @Query('limit') limit?: string) {
    const limitNumber = limit ? parseInt(limit, 10) : 10;
    return this.usersService.searchUsers(query, limitNumber);
  }

  @Get('staff')
  @ApiOperation({ 
    summary: 'Obtener usuarios del staff',
    description: 'Retorna una lista organizada de todos los usuarios del staff por rangos'
  })
  @ApiResponse({ status: 200, description: 'Lista del staff obtenida exitosamente' })
  getStaffUsers() {
    return this.usersService.getStaffUsers();
  }

  @Get(':id/roles')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Obtener roles actuales del usuario',
    description: 'Retorna los roles actuales del usuario desde la base de datos'
  })
  @ApiParam({ name: 'id', description: 'ID del usuario' })
  @ApiResponse({ status: 200, description: 'Roles del usuario obtenidos exitosamente' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  getCurrentUserRoles(
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.usersService.getCurrentUserRoles(id).then((payload) => {
      const versionIso = payload.lastUpdated
        ? new Date(payload.lastUpdated).toISOString()
        : new Date(0).toISOString();
      const etag = `W/"roles-${payload.userId}-${versionIso}"`;
      const clientETag = req.headers['if-none-match'];

      res.setHeader('ETag', etag);
      res.setHeader('X-Roles-Version', versionIso);
      res.setHeader('Cache-Control', 'private, max-age=0, must-revalidate');
      res.setHeader('Vary', 'If-None-Match');

      if (clientETag && clientETag === etag) {
        return res.status(304).end();
      }

      return res.status(200).json(payload);
    });
  }

  @Get(':id/roles/version')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Obtener versión de roles del usuario',
    description: 'Retorna una versión ligera (ETag) para sincronización eficiente de roles'
  })
  @ApiParam({ name: 'id', description: 'ID del usuario' })
  @ApiResponse({ status: 200, description: 'Versión de roles obtenida exitosamente' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  getCurrentUserRolesVersion(
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.usersService.getCurrentUserRolesVersion(id).then((payload) => {
      const etag = `W/"roles-${payload.userId}-${payload.version}"`;
      const clientETag = req.headers['if-none-match'];

      res.setHeader('ETag', etag);
      res.setHeader('Cache-Control', 'private, max-age=0, must-revalidate');
      res.setHeader('X-Roles-Version', payload.version);
      res.setHeader('Vary', 'If-None-Match');

      if (clientETag && clientETag === etag) {
        return res.status(304).end();
      }

      return res.status(200).json(payload);
    });
  }

  @Patch(':id/roles/test')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.DEV, UserRole.STAFF_MANAGER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Cambiar roles de usuario (SOLO PARA PRUEBAS)',
    description: 'Cambia los roles de un usuario para probar el sistema en tiempo real'
  })
  @ApiParam({ name: 'id', description: 'ID del usuario' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        roles: { type: 'string', description: 'Roles separados por coma (ej: "ADMIN,STAFF")' }
      },
      required: ['roles']
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Roles actualizados exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        userId: { type: 'string' },
        newRoles: { type: 'string' }
      }
    }
  })
  testChangeUserRoles(@Param('id') id: string, @Body() body: { roles: string }) {
    return this.usersService.testChangeUserRoles(id, body.roles);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Obtener usuario por ID',
    description: 'Retorna un usuario específico por su ID'
  })
  @ApiParam({ name: 'id', description: 'ID del usuario' })
  @ApiResponse({ status: 200, description: 'Usuario encontrado' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.DEV, UserRole.STAFF_MANAGER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Actualizar usuario',
    description: 'Actualiza los datos de un usuario específico'
  })
  @ApiParam({ name: 'id', description: 'ID del usuario' })
  @ApiResponse({ status: 200, description: 'Usuario actualizado exitosamente' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  @ApiBody({ type: UpdateUserDto })
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.DEV, UserRole.STAFF_MANAGER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Eliminar usuario',
    description: 'Elimina un usuario específico'
  })
  @ApiParam({ name: 'id', description: 'ID del usuario' })
  @ApiResponse({ status: 200, description: 'Usuario eliminado exitosamente' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado' })
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
