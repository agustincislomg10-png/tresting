import { Controller, Get, Post, UseGuards, Req, Res, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiExcludeEndpoint, ApiParam, ApiBody } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { DiscordAuthGuard } from './guards/discord-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type { Request, Response } from 'express';
import { ROLE_HIERARCHY, USER_ROLES, ROLE_PERMISSIONS, DISCORD_ROLE_MAPPING } from '../common/constants/app.constants';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('discord')
  @UseGuards(DiscordAuthGuard)
  @ApiOperation({ 
    summary: 'Iniciar autenticación con Discord',
    description: 'Redirige al usuario a Discord para autenticarse'
  })
  @ApiResponse({ 
    status: 302, 
    description: 'Redirección a Discord OAuth2' 
  })
  async discordAuth() {
    // Inicia el flujo de autenticación con Discord
  }

  @Post('discord')
  @ApiOperation({ 
    summary: 'Autenticar con código de Discord',
    description: 'Autentica al usuario usando el código de autorización de Discord'
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Código de autorización de Discord' }
      },
      required: ['code']
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Autenticación exitosa',
    schema: {
      type: 'object',
      properties: {
        access_token: { type: 'string' },
        user: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            username: { type: 'string' },
            avatar: { type: 'string' },
            roles: { type: 'array', items: { type: 'string' } },
            permissions: { type: 'array', items: { type: 'string' } }
          }
        }
      }
    }
  })
  async discordLogin(@Body() body: { code: string }) {
    return await this.authService.loginWithCode(body.code);
  }

  @Get('discord/callback')
  @UseGuards(DiscordAuthGuard)
  @ApiExcludeEndpoint()
  async discordCallback(@Req() req: Request, @Res() res: Response) {
    const loginResult = await this.authService.login(req.user);
    
    // Redirigir al frontend con el token
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    res.redirect(`${frontendUrl}/auth/callback?token=${loginResult.access_token}`);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Obtener perfil del usuario',
    description: 'Obtiene la información del perfil del usuario autenticado'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Perfil del usuario obtenido exitosamente',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        discordId: { type: 'string' },
        username: { type: 'string' },
        email: { type: 'string' },
        avatar: { type: 'string' },
        role: { type: 'string', enum: ['USER', 'STAFF', 'MEDIA', 'MODERATOR', 'ADMIN'] },
        isActive: { type: 'boolean' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    }
  })
  @ApiResponse({ 
    status: 401, 
    description: 'No autorizado - Token inválido o expirado' 
  })
  async getProfile(@Req() req: Request) {
    if (!req.user) {
      throw new Error('Usuario no autenticado');
    }
    return await this.authService.getUserById(req.user['id']);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Cerrar sesión',
    description: 'Cierra la sesión del usuario autenticado'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Sesión cerrada exitosamente',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Logout successful' }
      }
    }
  })
  @ApiResponse({ 
    status: 401, 
    description: 'No autorizado - Token inválido o expirado' 
  })
  async logout() {
    return { message: 'Logout successful' };
  }

  @Get('test-roles/:discordId')
  @ApiOperation({ 
    summary: 'Probar sincronización de roles (solo para testing)',
    description: 'Endpoint de prueba para verificar la sincronización de roles de Discord'
  })
  @ApiParam({ 
    name: 'discordId', 
    description: 'ID de Discord del usuario',
    example: '123456789012345678'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Roles sincronizados exitosamente',
    schema: {
      type: 'object',
      properties: {
        discordId: { type: 'string' },
        discordRoles: { type: 'array', items: { type: 'string' } },
        mappedRole: { type: 'string' },
        message: { type: 'string' }
      }
    }
  })
  async testRoleSync(@Param('discordId') discordId: string) {
    return await this.authService.testRoleSync(discordId);
  }

  @Post('sync-roles')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ 
    summary: 'Forzar sincronización de roles',
    description: 'Fuerza la sincronización de roles del usuario autenticado desde Discord'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Roles sincronizados exitosamente',
  })
  async forceSyncRoles(@Req() req: any) {
    return await this.authService.forceSyncUserRoles(req.user.userId);
  }

  @Get('roles-config')
  @ApiOperation({ 
    summary: 'Config de roles y permisos',
    description: 'Devuelve jerarquía de roles, permisos por rol y mapeo de Discord'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Configuración de roles',
  })
  getRolesConfig() {
    return {
      hierarchy: ROLE_HIERARCHY,
      roles: USER_ROLES,
      permissions: ROLE_PERMISSIONS,
      discordMapping: DISCORD_ROLE_MAPPING,
    };
  }
}
