import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { AppLoggerService } from '../services/logger.service';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    discordId: string;
    username: string;
    role: string;
  };
}

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  constructor(private readonly logger: AppLoggerService) {}

  use(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    const { ip, method, originalUrl: url } = req;
    const startTime = Date.now();

    // Filtrar rutas que no queremos loggear (favicon, assets, etc.)
    if (this.shouldSkipLogging(url)) {
      next();
      return;
    }

    // Log de la petición entrante (solo para rutas importantes)
    this.logger.logRequest({
      method,
      url,
      ip: this.getClientIp(req),
      userId: req.user?.id,
    });

    res.on('close', () => {
      const { statusCode } = res;
      const responseTime = Date.now() - startTime;

      // Log de la respuesta
      this.logger.logResponse({
        method,
        url,
        statusCode,
        responseTime,
        userId: req.user?.id,
      });

      // Log de performance solo si es muy lenta
      if (responseTime > 2000) {
        this.logger.logPerformance(`Respuesta lenta: ${method} ${url}`, responseTime, {
          userId: req.user?.id,
          statusCode,
          duration: responseTime,
        });
      }
    });

    next();
  }

  private shouldSkipLogging(url: string): boolean {
    const skipPatterns = [
      '/favicon.ico',
      '/robots.txt',
      '/health',
      '/metrics',
      '.css',
      '.js',
      '.png',
      '.jpg',
      '.jpeg',
      '.gif',
      '.svg',
      '.ico'
    ];
    
    return skipPatterns.some(pattern => url.includes(pattern));
  }

  private getClientIp(req: Request): string {
    return (req.headers['x-forwarded-for'] as string)?.split(',')[0] || 
           req.connection.remoteAddress || 
           req.socket.remoteAddress || 
           'unknown';
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}