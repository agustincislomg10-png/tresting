export class ForumCategory {
  id: string;
  name: string;
  description: string;
  color: string;
  icon?: string;
  position: number;
  isActive: boolean;
  requiredRole?: string; // Rol mínimo para ver la categoría
  createdAt: Date;
  updatedAt: Date;
}

export class ForumPost {
  id: string;
  categoryId: string;
  userId: string;
  title: string;
  content: string;
  imageUrl?: string; // URL única de imagen del post
  isPinned: boolean;
  isLocked: boolean;
  isDeleted: boolean;
  isActive: boolean; // Campo para manejar visibilidad activo/inactivo
  views: number;
  likes: number;
  dislikes: number;
  replyCount: number;
  lastReplyAt?: Date;
  lastReplyBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class ForumReply {
  id: string;
  postId: string;
  userId: string;
  content: string;
  images?: string[];
  isDeleted: boolean;
  likes: number;
  dislikes: number;
  parentReplyId?: string; // Para respuestas anidadas
  createdAt: Date;
  updatedAt: Date;
}

export class PostReaction {
  id: string;
  postId?: string;
  replyId?: string;
  userId: string;
  type: 'LIKE' | 'DISLIKE';
  createdAt: Date;
}

export class PostView {
  id: string;
  postId: string;
  userId?: string; // null para usuarios anónimos
  ipAddress: string;
  userAgent?: string;
  createdAt: Date;
}