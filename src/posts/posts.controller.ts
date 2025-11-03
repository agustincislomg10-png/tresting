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
  Put,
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
import { PostsService } from './posts.service';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  CreatePostDto,
  UpdatePostDto,
  ModeratePostDto,
  CreateReplyDto,
  UpdateReplyDto,
  CreateReactionDto,
  PostFiltersDto,
} from './dto/create-post.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PostPermissionsGuard, CanCreatePost, CanDeletePost, CanTogglePostStatus } from '../common/guards/post-permissions.guard';
import { RolesGuard, Roles, UserRole } from '../common/guards/roles.guard';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';

@ApiTags('posts')
@Controller('forum')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  // ==================== CATEGORÍAS ====================

  // Crear categoría (solo admin, dev, staff manager, staff)
  @Post('categories')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.DEV, UserRole.STAFF_MANAGER, UserRole.STAFF)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Crear nueva categoría',
    description: 'Crea una nueva categoría del foro (solo admin, dev, staff manager, staff)'
  })
  @ApiResponse({ status: 201, description: 'Categoría creada exitosamente' })
  @ApiResponse({ status: 401, description: 'No autorizado' })
  @ApiResponse({ status: 403, description: 'Permisos insuficientes' })
  @ApiBody({ type: CreateCategoryDto })
  async createCategory(@Body() createCategoryDto: CreateCategoryDto, @Req() req: AuthenticatedRequest) {
    return await this.postsService.createCategory(createCategoryDto);
  }

  // Obtener todas las categorías
  @Get('categories')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Obtener todas las categorías',
    description: 'Obtiene la lista de todas las categorías del foro'
  })
  @ApiResponse({ status: 200, description: 'Lista de categorías obtenida exitosamente' })
  async findAllCategories(@Req() req: AuthenticatedRequest) {
    const userRole = req.user.roles;
    return await this.postsService.findAllCategories(userRole);
  }

  // Obtener solo las categorías activas
  @Get('categories/active')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Obtener categorías activas',
    description: 'Obtiene solo las categorías activas del foro'
  })
  @ApiResponse({ status: 200, description: 'Lista de categorías activas obtenida exitosamente' })
  async findActiveCategories(@Req() req: AuthenticatedRequest) {
    return await this.postsService.findActiveCategories();
  }

  // Debug endpoint - obtener todas las categorías sin filtro
  @Get('categories/debug/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('JWT-auth')
  async findAllCategoriesDebug(@Req() req: AuthenticatedRequest) {
    return await this.postsService.findAllCategoriesDebug();
  }

  // Test endpoint - datos de prueba simples
  @Get('categories/test')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  async testCategories() {
    return {
      success: true,
      data: {
        categories: [
          {
            id: 'test1',
            name: 'Test Category 1',
            description: 'Test description 1',
            color: '#FF0000',
            isActive: true,
            createdAt: new Date().toISOString(),
            postCount: 0
          },
          {
            id: 'test2',
            name: 'Test Category 2',
            description: 'Test description 2',
            color: '#00FF00',
            isActive: true,
            createdAt: new Date().toISOString(),
            postCount: 0
          }
        ]
      }
    };
  }

  // Test endpoint sin autenticación
  @Get('categories/test-public')
  async testCategoriesPublic() {
    return {
      success: true,
      data: {
        categories: [
          {
            id: 'public1',
            name: 'Public Test Category 1',
            description: 'Public test description 1',
            color: '#FF0000',
            isActive: true,
            createdAt: new Date().toISOString(),
            postCount: 0
          },
          {
            id: 'public2',
            name: 'Public Test Category 2',
            description: 'Public test description 2',
            color: '#00FF00',
            isActive: true,
            createdAt: new Date().toISOString(),
            postCount: 0
          }
        ]
      }
    };
  }

  // Obtener categoría por ID
  @Get('categories/:id')
  async findCategoryById(@Param('id') id: string) {
    return await this.postsService.findCategoryById(id);
  }

  // Actualizar categoría (solo admin)
  @Patch('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Actualizar categoría',
    description: 'Actualiza una categoría del foro (solo admin puede editar nombres)'
  })
  @ApiResponse({ status: 200, description: 'Categoría actualizada exitosamente' })
  @ApiResponse({ status: 401, description: 'No autorizado' })
  @ApiResponse({ status: 403, description: 'Permisos insuficientes' })
  @ApiParam({ name: 'id', description: 'ID de la categoría' })
  @ApiBody({ type: UpdateCategoryDto })
  async updateCategory(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
    @Req() req: AuthenticatedRequest
  ) {
    return await this.postsService.updateCategory(id, updateCategoryDto);
  }

  // Eliminar categoría (solo admin)
  @Delete('categories/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Eliminar categoría',
    description: 'Elimina una categoría del foro (solo admin)'
  })
  @ApiResponse({ status: 200, description: 'Categoría eliminada exitosamente' })
  @ApiResponse({ status: 401, description: 'No autorizado' })
  @ApiResponse({ status: 403, description: 'Permisos insuficientes' })
  @ApiParam({ name: 'id', description: 'ID de la categoría' })
  async deleteCategory(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return await this.postsService.deleteCategory(id);
  }

  // ==================== POSTS ====================

  // Crear post
  @Post('posts')
  @UseGuards(JwtAuthGuard, PostPermissionsGuard)
  @CanCreatePost()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Crear nuevo post',
    description: 'Crea un nuevo post en el foro. Solo admin, dev y staff manager pueden crear posts.'
  })
  @ApiResponse({ status: 201, description: 'Post creado exitosamente' })
  @ApiResponse({ status: 401, description: 'No autorizado' })
  @ApiResponse({ status: 403, description: 'Sin permisos para crear posts' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiBody({ type: CreatePostDto })
  async createPost(@Req() req: AuthenticatedRequest, @Body() createPostDto: CreatePostDto) {
    const userId = req.user.id;
    return await this.postsService.createPost(createPostDto, userId);
  }

  // Obtener todos los posts con filtros
  @Get('posts')
  async findAllPosts(@Query() filters: PostFiltersDto, @Req() req: any) {
    const userId = req.user?.id || null;
    return await this.postsService.findAllPosts(filters, userId);
  }

  // Obtener post por ID
  @Get('posts/:id')
  async findPostById(@Param('id') id: string) {
    return await this.postsService.findPostById(id);
  }

  // Actualizar post
  @Patch('posts/:id')
  @UseGuards(JwtAuthGuard)
  async updatePost(
    @Param('id') id: string,
    @Body() updatePostDto: UpdatePostDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user.id;
    const userRole = req.user.roles; // Corregido: usar roles en lugar de role
    
    return await this.postsService.updatePost(id, updatePostDto, userId, userRole);
  }

  // Moderar post (solo staff)
  @Patch('posts/:id/moderate')
  @UseGuards(JwtAuthGuard)
  async moderatePost(
    @Param('id') id: string,
    @Body() moderatePostDto: ModeratePostDto,
  ) {
    return await this.postsService.moderatePost(id, moderatePostDto);
  }

  // Eliminar post
  @Delete('posts/:id')
  @UseGuards(JwtAuthGuard, PostPermissionsGuard)
  @CanDeletePost()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Eliminar post',
    description: 'Elimina un post del foro. Solo admin puede eliminar posts.'
  })
  @ApiResponse({ status: 200, description: 'Post eliminado exitosamente' })
  @ApiResponse({ status: 401, description: 'No autorizado' })
  @ApiResponse({ status: 403, description: 'Sin permisos para eliminar posts' })
  @ApiResponse({ status: 404, description: 'Post no encontrado' })
  @ApiParam({ name: 'id', description: 'ID del post a eliminar' })
  async deletePost(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    const userRole = req.user.roles; // Corregido: usar roles en lugar de role
    
    return await this.postsService.deletePost(id, userId, userRole);
  }

  // Cambiar estado activo/inactivo del post
  @Put('posts/:id/toggle-status')
  @UseGuards(JwtAuthGuard, PostPermissionsGuard)
  @CanTogglePostStatus()
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Cambiar estado del post',
    description: 'Cambia el estado activo/inactivo de un post. Solo admin, dev y staff manager pueden cambiar la visibilidad.'
  })
  @ApiResponse({ status: 200, description: 'Estado del post cambiado exitosamente' })
  @ApiResponse({ status: 401, description: 'No autorizado' })
  @ApiResponse({ status: 403, description: 'Sin permisos para cambiar el estado del post' })
  @ApiResponse({ status: 404, description: 'Post no encontrado' })
  @ApiParam({ name: 'id', description: 'ID del post' })
  @ApiBody({ 
    schema: { 
      type: 'object', 
      properties: { 
        isActive: { type: 'boolean', description: 'Estado activo/inactivo del post' } 
      },
      required: ['isActive']
    } 
  })
  async togglePostStatus(
    @Param('id') id: string, 
    @Body() body: { isActive: boolean },
    @Req() req: AuthenticatedRequest
  ) {
    const userId = req.user.id;
    const userRole = req.user.roles; // Corregido: usar roles en lugar de role
    
    return await this.postsService.togglePostStatus(id, body.isActive, userId, userRole);
  }

  // ==================== RESPUESTAS ====================

  // Crear respuesta
  @Post('posts/:id/replies')
  @UseGuards(JwtAuthGuard)
  async createReply(
    @Param('id') postId: string,
    @Body() createReplyDto: CreateReplyDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user.id;
    return await this.postsService.createReply(postId, userId, createReplyDto);
  }

  // Obtener respuestas de un post
  @Get('posts/:id/replies')
  async findRepliesByPost(
    @Param('id') postId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return await this.postsService.findRepliesByPost(
      postId,
      page || 1,
      limit || 20,
    );
  }

  // Actualizar respuesta
  @Patch('replies/:id')
  @UseGuards(JwtAuthGuard)
  async updateReply(
    @Param('id') id: string,
    @Body() updateReplyDto: UpdateReplyDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user.id;
    const userRole = req.user.roles;
    const isStaff = ['ADMIN', 'MODERATOR', 'STAFF'].includes(userRole);
    
    return await this.postsService.updateReply(id, updateReplyDto, userId, isStaff);
  }

  // Eliminar respuesta
  @Delete('replies/:id')
  @UseGuards(JwtAuthGuard)
  async deleteReply(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    const userRole = req.user.roles;
    const isStaff = ['ADMIN', 'MODERATOR', 'STAFF'].includes(userRole);
    
    return await this.postsService.deleteReply(id, userId, isStaff);
  }

  // Crear reacción
  @Post('reactions')
  @UseGuards(JwtAuthGuard)
  async createReaction(
    @Body() createReactionDto: CreateReactionDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user.id;
    return await this.postsService.toggleReaction(userId, createReactionDto);
  }
}
