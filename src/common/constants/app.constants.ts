// Roles de usuario (valores son las etiquetas visibles tal cual en Discord)
export const USER_ROLES = {
  // Compatibilidad existente
  USER: 'USER',
  STAFF: 'STAFF',
  MEDIA: 'MEDIA',
  MODERATOR: 'MODERATOR',
  ADMIN: 'ADMIN',

  // VIPs (solo visual, mismos permisos que USER)
  HELLE: 'HELLE',
  LOTUS: 'LOTUS',
  ROSE: 'ROSE',
  ROSE_PLUS: 'ROSE+',
  NOVA: 'NOVA',
  STAR: 'STAR',

  // Pre-staff
  SOPORTE: 'SOPORTE',
  TRIAL: 'TRIAL',

  // Moderación escalonada
  JUNIOR: 'JUNIOR',
  MOD: 'MOD',
  MOD_PLUS: 'MOD+',
  HEAD_MOD: 'HEAD MOD',
  STAFF_MANAGER: 'STAFF MANAGER',

  // Administración y desarrollo
  DEV: 'DEV',

  // Media
  MEDIA_TEAM: 'Media Team',
  CONTENT_CREATOR: 'Content Creator',

  // Roles generales
  SUPPORT: 'Support',
  MEMBER: 'Member',
  VERIFIED: 'Verified',
} as const;

// Jerarquía de roles (de mayor a menor privilegio)
// Ordena los nombres visibles para seleccionar el rol más alto entre múltiples roles de Discord
export const ROLE_HIERARCHY = [
  USER_ROLES.ADMIN,
  USER_ROLES.DEV,
  USER_ROLES.STAFF_MANAGER,
  USER_ROLES.HEAD_MOD,
  USER_ROLES.MOD_PLUS,
  USER_ROLES.MOD,
  USER_ROLES.JUNIOR,
  USER_ROLES.STAFF, // compatibilidad genérica
  USER_ROLES.TRIAL,
  USER_ROLES.SOPORTE,
  // Media (tratados como media): STAR y NOVA
  USER_ROLES.STAR,
  USER_ROLES.NOVA,
  // VIPs (de mayor a menor, siguen estando por encima de USER para que se muestren)
  USER_ROLES.ROSE_PLUS,
  USER_ROLES.ROSE,
  USER_ROLES.LOTUS,
  USER_ROLES.HELLE,
  // Roles generales
  USER_ROLES.VERIFIED,
  USER_ROLES.MEMBER,
  USER_ROLES.SUPPORT,
  // Base
  USER_ROLES.USER,
] as const;

// Mapeo de roles de Discord a nombres internos visibles (case-insensitive)
export const DISCORD_ROLE_MAPPING = {
  // Roles de administración y desarrollo
  'admin': USER_ROLES.ADMIN,
  'dev': USER_ROLES.DEV,

  // Moderación y staff
  'staff manager': USER_ROLES.STAFF_MANAGER,
  'staff': USER_ROLES.STAFF,
  'soporte': USER_ROLES.SOPORTE,
  'trial': USER_ROLES.TRIAL,
  'trial-mod': USER_ROLES.TRIAL,
  'head mod': USER_ROLES.HEAD_MOD,
  'mod+': USER_ROLES.MOD_PLUS,
  'mod': USER_ROLES.MOD,
  'junior': USER_ROLES.JUNIOR,
  'junior mod': USER_ROLES.JUNIOR,
  'moderator': USER_ROLES.MODERATOR, // compatibilidad

  // Roles de media
  'media team': USER_ROLES.MEDIA_TEAM,
  'content creator': USER_ROLES.CONTENT_CREATOR,

  // Roles VIP
  'helle': USER_ROLES.HELLE,
  'lotus': USER_ROLES.LOTUS,
  'rose': USER_ROLES.ROSE,
  'rose+': USER_ROLES.ROSE_PLUS,
  'nova': USER_ROLES.NOVA,
  'star': USER_ROLES.STAR,

  // Roles generales
  'support': USER_ROLES.SUPPORT,
  'member': USER_ROLES.MEMBER,
  'verified': USER_ROLES.VERIFIED,
} as const;

// Permisos por rol visible interno (puedes ampliar o ajustar según tus necesidades)
export const ROLE_PERMISSIONS: Record<string, string[]> = {
  // Administración y desarrollo
  [USER_ROLES.ADMIN]: [
    // Base de usuario
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
    // Gestión total
    'users:manage',
    'tickets:manage',
    'forms:manage',
    'forum:manage',
    'webhooks:manage',
    'upload:manage',
    'ban_appeals:manage',
    'user_reports:manage',
  ],
  [USER_ROLES.DEV]: [
    // Base de usuario
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
    // Gestión total
    'users:manage',
    'tickets:manage',
    'forms:manage',
    'forum:manage',
    'webhooks:manage',
    'upload:manage',
    'ban_appeals:manage',
    'user_reports:manage',
  ],

  // Staff y moderación
  [USER_ROLES.STAFF_MANAGER]: [
    // Base de usuario
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
    // Gestión y revisión
    'tickets:manage',
    'forms:review',
    'forms:manage',
    'forum:manage',
    'ban_appeals:manage',
    'user_reports:manage',
  ],
  [USER_ROLES.HEAD_MOD]: [
    // Base de usuario
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:media',
    'ban_appeals:create',
    // Vistas sin decisión
    'tickets:view',
    'ban_appeals:view',
    'user_reports:view',
    'forms:view:media',
  ],
  [USER_ROLES.MOD_PLUS]: [
    // Base de usuario
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:media',
    'ban_appeals:create',
    // Vistas sin decisión
    'tickets:view',
    'ban_appeals:view',
    'user_reports:view',
    'forms:view:media',
  ],
  [USER_ROLES.MOD]: [
    // Base de usuario
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:media',
    'ban_appeals:create',
    // Vistas sin decisión
    'tickets:view',
    'ban_appeals:view',
    'user_reports:view',
    'forms:view:media',
  ],
  [USER_ROLES.JUNIOR]: [
    // Base de usuario
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:media',
    'ban_appeals:create',
    // Vistas básicas
    'tickets:view',
    'ban_appeals:view',
    'user_reports:view',
  ],
  [USER_ROLES.TRIAL]: [
    // Base de usuario (sin aplicar a staff)
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:media',
    'ban_appeals:create',
    // Vistas básicas
    'tickets:view',
    'ban_appeals:view',
    'user_reports:view',
  ],
  [USER_ROLES.SOPORTE]: [
    // Base de usuario (sin aplicar a staff)
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:media',
    'ban_appeals:create',
    // Vistas básicas
    'tickets:view',
    'ban_appeals:view',
    'user_reports:view',
  ],

  // Media
  [USER_ROLES.MEDIA_TEAM]: [
    // Base de usuario (ya son media → no aplicar a media)
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'ban_appeals:create',
    // Capacidades propias
    'media:submit',
  ],
  [USER_ROLES.CONTENT_CREATOR]: [
    // Base de usuario (ya son media → no aplicar a media)
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'ban_appeals:create',
    // Capacidades propias
    'media:submit',
  ],
  [USER_ROLES.MEDIA]: [
    // Base de usuario (ya son media → no aplicar a media)
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'ban_appeals:create',
    // Capacidades propias
    'media:submit',
  ],

  // VIPs (mismos permisos que usuario estándar)
  [USER_ROLES.STAR]: [
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'ban_appeals:create',
  ],
  [USER_ROLES.NOVA]: [
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'ban_appeals:create',
  ],
  [USER_ROLES.ROSE_PLUS]: [
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
  ],
  [USER_ROLES.ROSE]: [
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
  ],
  [USER_ROLES.LOTUS]: [
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
  ],
  [USER_ROLES.HELLE]: [
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
  ],

  // Roles generales
  [USER_ROLES.VERIFIED]: [
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
  ],
  [USER_ROLES.MEMBER]: [
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
  ],
  [USER_ROLES.SUPPORT]: [
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
  ],

  // Base (compatibilidad)
  [USER_ROLES.MODERATOR]: [
    // Base de usuario
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
    // Capacidades históricas
    'tickets:moderate',
    'forum:moderate',
    'users:view',
  ],
  [USER_ROLES.STAFF]: [
    // Base de usuario
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
    // Capacidades históricas
    'tickets:review',
    'forms:review',
    'users:view',
  ],
  [USER_ROLES.USER]: [
    'forum:read',
    'tickets:create',
    'user_reports:create',
    'forms:submit:staff',
    'forms:submit:media',
    'ban_appeals:create',
  ],
};

// Estados de aplicaciones
export const APPLICATION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
} as const;

// Estados de tickets
export const TICKET_STATUS = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
} as const;

// Prioridades de tickets
export const TICKET_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
} as const;

// Categorías de tickets
export const TICKET_CATEGORY = {
  TECHNICAL: 'technical',
  BILLING: 'billing',
  GENERAL: 'general',
  BUG_REPORT: 'bug_report',
  FEATURE_REQUEST: 'feature_request',
} as const;

// Tipos de formularios
export const FORM_TYPE = {
  STAFF_APPLICATION: 'staff_application',
  MEDIA_APPLICATION: 'media_application',
  BAN_APPEAL: 'ban_appeal',
} as const;

// Tipos de reacciones
export const REACTION_TYPE = {
  LIKE: 'like',
  DISLIKE: 'dislike',
} as const;

// Límites de archivos
export const FILE_LIMITS = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  MAX_FILES: 10,
  ALLOWED_MIME_TYPES: [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
  ],
} as const;

// Configuración de paginación
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
} as const;

// Configuración de rate limiting
export const RATE_LIMIT = {
  TTL: 60000, // 1 minuto
  LIMIT: 10, // 10 requests por minuto
} as const;

// Mensajes de error comunes
export const ERROR_MESSAGES = {
  UNAUTHORIZED: 'No autorizado',
  FORBIDDEN: 'Acceso denegado',
  NOT_FOUND: 'Recurso no encontrado',
  BAD_REQUEST: 'Solicitud inválida',
  INTERNAL_ERROR: 'Error interno del servidor',
  VALIDATION_ERROR: 'Error de validación',
  DUPLICATE_ENTRY: 'Ya existe un registro con estos datos',
  INVALID_CREDENTIALS: 'Credenciales inválidas',
  TOKEN_EXPIRED: 'Token expirado',
  INVALID_TOKEN: 'Token inválido',
} as const;

// Mensajes de éxito
export const SUCCESS_MESSAGES = {
  CREATED: 'Recurso creado exitosamente',
  UPDATED: 'Recurso actualizado exitosamente',
  DELETED: 'Recurso eliminado exitosamente',
  RETRIEVED: 'Datos obtenidos exitosamente',
  OPERATION_COMPLETED: 'Operación completada exitosamente',
} as const;

// Configuración de Discord
export const DISCORD_CONFIG = {
  ID_REGEX: /^\d{17,19}$/,
  WEBHOOK_TYPES: {
    APPLICATIONS: 'applications',
    TICKETS: 'tickets',
    MODERATION: 'moderation',
    GENERAL: 'general',
    POSTS: 'posts',
  },
} as const;

// Configuración de validación
export const VALIDATION_CONFIG = {
  PASSWORD_MIN_LENGTH: 8,
  USERNAME_MIN_LENGTH: 3,
  USERNAME_MAX_LENGTH: 30,
  TITLE_MAX_LENGTH: 200,
  DESCRIPTION_MAX_LENGTH: 2000,
  CONTENT_MAX_LENGTH: 10000,
} as const;