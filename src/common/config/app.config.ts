import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface DatabaseConfig {
  url: string;
}

export interface JwtConfig {
  secret: string;
  expiresIn: string;
}

export interface DiscordConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  webhooks: {
    applications: string;
    tickets: string;
    moderation: string;
    general: string;
    posts: string;
  };
}

export interface ServerConfig {
  port: number;
  nodeEnv: string;
  corsOrigin: string;
}

export interface UploadConfig {
  maxFileSize: number;
  maxFiles: number;
  uploadPath: string;
}

@Injectable()
export class AppConfigService {
  constructor(private configService: ConfigService) {}

  get database(): DatabaseConfig {
    return {
      url: this.configService.get<string>('DATABASE_URL') || '',
    };
  }

  get jwt(): JwtConfig {
    return {
      secret: this.configService.get<string>('JWT_SECRET') || 'default-secret',
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN') || '7d',
    };
  }

  get discord(): DiscordConfig {
    return {
      clientId: this.configService.get<string>('DISCORD_CLIENT_ID') || '',
      clientSecret: this.configService.get<string>('DISCORD_CLIENT_SECRET') || '',
      redirectUri: this.configService.get<string>('DISCORD_REDIRECT_URI') || '',
      webhooks: {
        applications: this.configService.get<string>('DISCORD_WEBHOOK_APPLICATIONS') || '',
        tickets: this.configService.get<string>('DISCORD_WEBHOOK_TICKETS') || '',
        moderation: this.configService.get<string>('DISCORD_WEBHOOK_MODERATION') || '',
        general: this.configService.get<string>('DISCORD_WEBHOOK_GENERAL') || '',
        posts: this.configService.get<string>('DISCORD_WEBHOOK_POSTS') || '',
      },
    };
  }

  get server(): ServerConfig {
    return {
      port: parseInt(this.configService.get<string>('PORT') || '3001', 10),
      nodeEnv: this.configService.get<string>('NODE_ENV') || 'development',
      corsOrigin: this.configService.get<string>('CORS_ORIGIN') || 'http://localhost:5173,http://localhost:5174',
    };
  }

  get upload(): UploadConfig {
    return {
      maxFileSize: parseInt(this.configService.get<string>('MAX_FILE_SIZE') || '5242880', 10), // 5MB
      maxFiles: parseInt(this.configService.get<string>('MAX_FILES') || '10', 10),
      uploadPath: this.configService.get<string>('UPLOAD_PATH') || './uploads',
    };
  }

  get isDevelopment(): boolean {
    return this.server.nodeEnv === 'development';
  }

  get isProduction(): boolean {
    return this.server.nodeEnv === 'production';
  }

  get isTest(): boolean {
    return this.server.nodeEnv === 'test';
  }

  /**
   * Valida que todas las variables de entorno requeridas estén presentes
   */
  validateConfig(): void {
    const requiredVars = [
      'DATABASE_URL',
      'JWT_SECRET',
      'DISCORD_CLIENT_ID',
      'DISCORD_CLIENT_SECRET',
      'DISCORD_REDIRECT_URI',
    ];

    const missingVars = requiredVars.filter(
      (varName) => !this.configService.get<string>(varName)
    );

    if (missingVars.length > 0) {
      throw new Error(
        `Faltan las siguientes variables de entorno requeridas: ${missingVars.join(', ')}`
      );
    }
  }

  /**
   * Obtiene una variable de entorno con valor por defecto
   */
  get<T = string>(key: string, defaultValue?: T): T | undefined {
    return this.configService.get<T>(key) ?? defaultValue;
  }

  /**
   * Obtiene una variable de entorno requerida
   */
  getOrThrow<T = string>(key: string): T {
    const value = this.configService.get<T>(key);
    if (value === undefined || value === null) {
      throw new Error(`Variable de entorno requerida no encontrada: ${key}`);
    }
    return value;
  }
}