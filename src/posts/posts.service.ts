import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service';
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
  ReactionType,
} from './dto/create-post.dto';
import { WebhooksService } from '../webhooks/webhooks.service';

@Injectable()
export class PostsService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly webhooksService: WebhooksService,
    private readonly configService: ConfigService,
  ) {}

  // ==================== CATEGORÍAS ====================

  async createCategory(createCategoryDto: CreateCategoryDto) {
    try {
      const category = await this.databaseService.forumCategory.create({
        data: {
          name: createCategoryDto.name,
          description: createCategoryDto.description,
          color: createCategoryDto.color || '#3B82F6',
          isActive: true
        }
      });

      return {
        success: true,
        data: { category }
      };
    } catch (error) {
      console.error('Error creating category:', error);
      if (error.code === 'P2002') {
        throw new Error('Ya existe una categoría con ese nombre');
      }
      throw new Error('Error al crear la categoría');
    }
  }

  async findAllCategories(userRole?: string) {
    try {
      // Para administradores, mostrar todas las categorías (activas e inactivas)
      // Para otros usuarios, solo mostrar categorías activas
      const isAdmin = userRole && ['ADMIN', 'DEV'].some(role => userRole.includes(role));
      
      const categories = await this.databaseService.forumCategory.findMany({
        where: isAdmin ? {} : { isActive: true },
        select: {
          id: true,
          name: true,
          description: true,
          color: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: {
              posts: true
            }
          }
        },
        orderBy: {
          name: 'asc'
        }
      });

      return {
        success: true,
        data: {
          categories: categories.map(category => ({
            ...category,
            postCount: category._count.posts
          }))
        }
      };
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw new Error('Error al obtener las categorías');
    }
  }

  async findActiveCategories() {
    try {
      const categories = await this.databaseService.forumCategory.findMany({
        where: {
          isActive: true
        },
        select: {
          id: true,
          name: true,
          description: true,
          color: true,
          createdAt: true,
          _count: {
            select: {
              posts: true
            }
          }
        },
        orderBy: {
          name: 'asc'
        }
      });

      return {
        success: true,
        data: {
          categories: categories.map(category => ({
            ...category,
            postCount: category._count.posts
          }))
        }
      };
    } catch (error) {
      console.error('Error fetching active categories:', error);
      throw new Error('Error al obtener las categorías activas');
    }
  }

  // Debug method - get all categories without isActive filter
  async findAllCategoriesDebug() {
    try {
      const categories = await this.databaseService.forumCategory.findMany({
        select: {
          id: true,
          name: true,
          description: true,
          color: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: {
              posts: true
            }
          }
        },
        orderBy: {
          name: 'asc'
        }
      });

      return {
        success: true,
        data: {
          categories: categories.map(category => ({
            ...category,
            postCount: category._count.posts
          }))
        }
      };
    } catch (error) {
      console.error('Error fetching categories (debug):', error);
      throw new Error('Error al obtener las categorías (debug)');
    }
  }

  async findCategoryById(id: string) {
    try {
      const category = await this.databaseService.forumCategory.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          description: true,
          color: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: {
              posts: true
            }
          }
        }
      });

      if (!category) {
        throw new NotFoundException('Categoría no encontrada');
      }

      return {
        success: true,
        data: {
          category: {
            ...category,
            postCount: category._count.posts
          }
        }
      };
    } catch (error) {
      console.error('Error fetching category by ID:', error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new Error('Error al obtener la categoría');
    }
  }

  async updateCategory(id: string, updateCategoryDto: UpdateCategoryDto) {
    try {
      // Verificar que la categoría existe
      const existingCategory = await this.databaseService.forumCategory.findUnique({
        where: { id }
      });

      if (!existingCategory) {
        throw new NotFoundException('Categoría no encontrada');
      }

      // Verificar si el nombre ya existe en otra categoría
      if (updateCategoryDto.name && updateCategoryDto.name !== existingCategory.name) {
        const nameExists = await this.databaseService.forumCategory.findFirst({
          where: {
            name: updateCategoryDto.name,
            id: { not: id }
          }
        });

        if (nameExists) {
          throw new BadRequestException('Ya existe una categoría con ese nombre');
        }
      }

      const updatedCategory = await this.databaseService.forumCategory.update({
        where: { id },
        data: {
          ...(updateCategoryDto.name && { name: updateCategoryDto.name }),
          ...(updateCategoryDto.description !== undefined && { description: updateCategoryDto.description }),
          ...(updateCategoryDto.color && { color: updateCategoryDto.color }),
          ...(updateCategoryDto.isActive !== undefined && { isActive: updateCategoryDto.isActive }),
          updatedAt: new Date()
        },
        select: {
          id: true,
          name: true,
          description: true,
          color: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              posts: true
            }
          }
        }
      });

      return {
        success: true,
        data: {
          category: {
            ...updatedCategory,
            postCount: updatedCategory._count.posts
          }
        }
      };
    } catch (error) {
      console.error('Error updating category:', error);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      if (error.code === 'P2002') {
        throw new BadRequestException('Ya existe una categoría con ese nombre');
      }
      throw new Error('Error al actualizar la categoría');
    }
  }

  async deleteCategory(id: string) {
    try {
      // Verificar que la categoría existe
      const existingCategory = await this.databaseService.forumCategory.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              posts: true
            }
          }
        }
      });

      if (!existingCategory) {
        throw new NotFoundException('Categoría no encontrada');
      }

      // Verificar si la categoría tiene posts asociados
      if (existingCategory._count.posts > 0) {
        throw new BadRequestException('No se puede eliminar una categoría que tiene posts asociados');
      }

      await this.databaseService.forumCategory.delete({
        where: { id }
      });

      return {
        success: true,
        message: 'Categoría eliminada exitosamente'
      };
    } catch (error) {
      console.error('Error deleting category:', error);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new Error('Error al eliminar la categoría');
    }
  }

  // ==================== POSTS ====================

  async createPost(createPostDto: CreatePostDto, userId: string) {
    // Verificar que la categoría existe
    const category = await this.databaseService.forumCategory.findUnique({
      where: { id: createPostDto.categoryId }
    });

    if (!category) {
      throw new NotFoundException('La categoría especificada no existe');
    }

    // Preparar imagen desde DTO (solo URL o ruta servible)
    const firstImage = createPostDto.images?.[0];
    const imageUrl = firstImage || undefined;

    const post = await this.databaseService.forumPost.create({
      data: {
        title: createPostDto.title,
        content: createPostDto.content,
        categoryId: createPostDto.categoryId,
        authorId: userId,
        isActive: true,
        imageUrl: imageUrl,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            avatar: true,
            roles: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
      },
    });

    // Construir URL del post para el webhook
    const frontendBase = this.configService.get<string>('FRONTEND_BASE_URL') || 'http://localhost:5173';
    const slug = createPostDto.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const postUrl = `${frontendBase}/post/${slug}`;

    const backendBase = this.configService.get<string>('BACKEND_BASE_URL') || '';
    const imageUrlForEmbed = firstImage
      ? firstImage.startsWith('/')
        ? `${backendBase}${firstImage}`
        : firstImage
      : undefined;

    try {
      await this.webhooksService.notifyNewPost(createPostDto.title, postUrl, imageUrlForEmbed);
      await this.databaseService.forumPost.update({
        where: { id: post.id },
        data: { discordWebhookSent: true },
      });
    } catch (err) {
      console.error('Error enviando webhook de nuevo post:', err?.message || err);
    }

    return post;
  }

  async findAllPosts(filters: PostFiltersDto, userRole?: string) {
    const {
      categoryId,
      userId,
      search,
      isPinned,
      sortBy = 'newest',
      page = 1,
      limit = 10,
    } = filters;

    const skip = (page - 1) * limit;

    // Construir filtros
    const where: any = {};

    // Filtrar por posts activos por defecto, a menos que el usuario tenga permisos especiales
    if (!userRole) {
      where.isActive = true;
    } else {
      // Convertir roles string a array
      const rolesArray = userRole.split(',').map(role => role.trim());
      const hasSpecialPermissions = ['ADMIN', 'DEV', 'STAFF_MANAGER'].some(role => rolesArray.includes(role));
      
      if (!hasSpecialPermissions) {
        where.isActive = true;
      }
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }
    if (userId) where.authorId = userId;
    if (isPinned !== undefined) {
      console.warn('isPinned filtro ignorado - no disponible en el schema actual');
    }
    if (search) {
      // Quitar mode: 'insensitive' para compatibilidad con la versión actual de Prisma
      // El filtro será sensible a mayúsculas/minúsculas según configuración por defecto
      where.OR = [
        { title: { contains: search } },
        { content: { contains: search } },
      ];
    }

    // Construir ordenamiento
    let orderBy: any = {};
    switch (sortBy) {
      case 'oldest':
        orderBy = { createdAt: 'asc' };
        break;
      case 'popular':
        console.warn('ordenamiento por likes no disponible - usando createdAt');
        orderBy = { createdAt: 'desc' };
        break;
      case 'replies':
        console.warn('ordenamiento por replyCount no disponible - usando createdAt');
        orderBy = { createdAt: 'desc' };
        break;
      default:
        orderBy = { createdAt: 'desc' };
    }

    const [posts, total] = await Promise.all([
      this.databaseService.forumPost.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: {
          id: true,
          authorId: true,
          categoryId: true,
          title: true,
          content: true,
          imageUrl: true,
          isActive: true,
          discordWebhookSent: true,
          createdAt: true,
          updatedAt: true,
          author: {
            select: {
              id: true,
              username: true,
              avatar: true,
              roles: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              color: true,
            },
          },
        },
      }),
      this.databaseService.forumPost.count({ where }),
    ]);

    // Debug: Log para ver qué posts se están devolviendo
    console.log('🔍 DEBUG - Posts encontrados:', posts.length);
    console.log('🔍 DEBUG - Filtros aplicados:', JSON.stringify(where, null, 2));
    if (posts.length > 0) {
      console.log('🔍 DEBUG - Primer post:', {
        id: posts[0].id,
        title: posts[0].title,
        content: posts[0].content.substring(0, 50) + '...',
      });
    }

    const backendBase = this.configService.get<string>('BACKEND_BASE_URL') || '';
    const postsWithUrl = posts.map(p => ({
      ...p,
      imageUrl: this.buildImageUrl(p.imageUrl),
    }));

    return {
      posts: postsWithUrl,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async findPostById(id: string) {
    const post = await this.databaseService.forumPost.findUnique({
      where: { id },
      include: {
        author: {
           select: {
             id: true,
             username: true,
             avatar: true,
             roles: true,
           },
         },
      },
    });

    if (!post) {
      throw new NotFoundException('Post no encontrado');
    }

    return {
      ...post,
      imageUrl: this.buildImageUrl(post.imageUrl),
    };
  }

  async updatePost(id: string, updatePostDto: UpdatePostDto, userId: string, userRole: string) {
    const post = await this.findPostById(id);

    // Verificar permisos
    if (post.authorId !== userId && !['ADMIN', 'MODERATOR'].includes(userRole)) {
      throw new ForbiddenException('No tienes permisos para editar este post');
    }

    // Preparar imagen desde DTO (si se envía)
    const firstImage = updatePostDto.images?.[0];
    const imageUrl = firstImage || undefined;

    return await this.databaseService.forumPost.update({
      where: { id },
      data: {
        title: updatePostDto.title,
        content: updatePostDto.content,
        ...(updatePostDto.images && {
          imageUrl,
        }),
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            avatar: true,
            roles: true,
          },
        },
      },
    });
  }

  async moderatePost(id: string, moderatePostDto: ModeratePostDto) {
    throw new Error('Funcionalidad de moderación deshabilitada - campos isPinned, isLocked, isDeleted no existen en el esquema');
  }

  async deletePost(id: string, userId: string, userRoles: string) {
    const post = await this.findPostById(id);

    // Convertir roles string a array
    const rolesArray = userRoles ? userRoles.split(',').map(role => role.trim()) : [];

    // Solo ADMIN puede eliminar posts (según los requerimientos)
    if (!rolesArray.includes('ADMIN')) {
      throw new ForbiddenException('Solo el administrador puede eliminar posts');
    }

    // Como no hay campo isDeleted, eliminamos el post completamente
    return await this.databaseService.forumPost.delete({
      where: { id },
    });
  }

  async togglePostStatus(id: string, isActive: boolean, userId: string, userRoles: string) {
    const post = await this.findPostById(id);

    // Convertir roles string a array
    const rolesArray = userRoles ? userRoles.split(',').map(role => role.trim()) : [];

    // Solo ADMIN, DEV y STAFF_MANAGER pueden cambiar el estado
    const allowedRoles = ['ADMIN', 'DEV', 'STAFF_MANAGER'];
    const hasPermission = allowedRoles.some(role => rolesArray.includes(role));
    
    if (!hasPermission) {
      throw new ForbiddenException('Solo admin, dev y staff manager pueden cambiar la visibilidad de posts');
    }

    // Actualizar el estado del post
    const updatedPost = await this.databaseService.forumPost.update({
      where: { id },
      data: { isActive },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            avatar: true,
            roles: true,
          },
        },
      },
    });

    return {
      message: `Post ${isActive ? 'activado' : 'desactivado'} exitosamente`,
      post: updatedPost,
    };
  }

  // ==================== RESPUESTAS ====================

  async createReply(postId: string, userId: string, createReplyDto: CreateReplyDto) {
    throw new Error('Funcionalidad de respuestas deshabilitada - modelo ForumReply no existe en el esquema');
  }

  async findRepliesByPost(postId: string, page: number = 1, limit: number = 20) {
    throw new Error('Funcionalidad de respuestas deshabilitada - modelo ForumReply no existe en el esquema');
  }

  async updateReply(id: string, updateReplyDto: UpdateReplyDto, userId: string, isStaff: boolean) {
    throw new Error('Funcionalidad de respuestas deshabilitada - modelo ForumReply no existe en el esquema');
  }

  async deleteReply(id: string, userId: string, isStaff: boolean) {
    throw new Error('Funcionalidad de respuestas deshabilitada - modelo ForumReply no existe en el esquema');
  }

  // ==================== REACCIONES ====================

  async toggleReaction(userId: string, createReactionDto: CreateReactionDto) {
    throw new Error('Funcionalidad de reacciones deshabilitada - modelo PostReaction no existe en el esquema');
  }

  // ==================== MÉTODOS AUXILIARES ====================

  private async updateReactionCounts(type: ReactionType, increment: number, postId?: string, replyId?: string) {
    throw new Error('Funcionalidad de conteo de reacciones deshabilitada - modelo PostReaction no existe en el esquema');
  }

  private async incrementPostViews(postId: string, userId: string) {
    // Funcionalidad de vistas deshabilitada - modelos PostView y campo views no existen en el esquema
    // TODO: Implementar cuando se agreguen los modelos correspondientes al esquema de Prisma
  }

  async getForumStats() {
    const totalPosts = await this.databaseService.forumPost.count();

    return {
      totalPosts,
      totalReplies: 0, // No ForumReply model exists
      totalCategories: 0, // No ForumCategory model exists
      totalTopics: totalPosts,
    };
  }

  private buildImageUrl(imageName?: string | null): string | undefined {
    if (!imageName) return undefined;
    const backendBase = (this.configService.get<string>('BACKEND_BASE_URL') || '').replace(/\/+$/, '');
    const raw = String(imageName).trim();
    if (!raw) return undefined;

    // URL absoluta
    if (/^https?:\/\//i.test(raw)) return raw;

    // Endpoints de subida sin filename: inválidos para servir
    if (/^\/api\/upload\/(image|images|avatar)\/?$/i.test(raw)) {
      return undefined;
    }

    // Ruta válida de API para servir: /api/upload/:subfolder/:filename
    if (/^\/api\/upload\/(images|avatars)\/[^\/]+$/i.test(raw)) {
      const normalized = raw.replace(/^\/api/, '');
      return `${backendBase}${normalized}`;
    }

    // Ruta de servicio sin /api
    if (raw.startsWith('/upload/')) {
      return `${backendBase}${raw}`;
    }

    // Ruta de filesystem: /uploads/subfolder/filename -> mapear a /upload
    if (raw.startsWith('/uploads/')) {
      const parts = raw.split('/');
      const subfolder = parts[2] || 'images';
      const filename = parts[3] || '';
      if (!filename) return undefined;
      return `${backendBase}/upload/${subfolder}/${filename}`;
    }

    // Fallback: tratarlo como nombre de archivo en 'images'
    const filename = raw.replace(/^\/+/, '');
    return `${backendBase}/upload/images/${filename}`;
  }
}
