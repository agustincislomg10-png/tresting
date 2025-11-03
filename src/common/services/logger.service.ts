import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import { AppConfigService } from '../config/app.config';

export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  LOG = 2,
  DEBUG = 3,
  VERBOSE = 4,
}

export interface LogContext {
  userId?: string;
  requestId?: string;
  ip?: string;
  userAgent?: string;
  method?: string;
  url?: string;
  statusCode?: number;
  responseTime?: number;
  [key: string]: any;
}

@Injectable()
export class AppLoggerService implements NestLoggerService {
  private readonly logLevel: LogLevel;

  constructor(private readonly configService: AppConfigService) {
    this.logLevel = this.getLogLevel();
  }

  private getLogLevel(): LogLevel {
    const level = (this.configService.get('LOG_LEVEL', 'LOG') || 'LOG').toUpperCase();
    return LogLevel[level as keyof typeof LogLevel] ?? LogLevel.LOG;
  }

  private shouldLog(level: LogLevel): boolean {
    return level <= this.logLevel;
  }

  private formatMessage(message: string, context?: LogContext): string {
    const timestamp = new Date().toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    
    if (!context) {
      return `\x1b[90m[${timestamp}]\x1b[0m ${message}`;
    }

    // Formato mejorado para diferentes tipos de logs
    if (context.type === 'REQUEST') {
      return `\x1b[90m[${timestamp}]\x1b[0m \x1b[36m→\x1b[0m \x1b[1m${context.method}\x1b[0m \x1b[32m${context.url}\x1b[0m \x1b[90m(${context.ip})\x1b[0m`;
    }
    
    if (context.type === 'RESPONSE') {
      const statusColor = this.getStatusColor(context.statusCode);
      const responseTime = context.responseTime || 0;
      const timeColor = responseTime > 1000 ? '\x1b[31m' : responseTime > 500 ? '\x1b[33m' : '\x1b[32m';
      return `\x1b[90m[${timestamp}]\x1b[0m \x1b[36m←\x1b[0m \x1b[1m${context.method}\x1b[0m \x1b[32m${context.url}\x1b[0m ${statusColor}${context.statusCode}\x1b[0m ${timeColor}${responseTime}ms\x1b[0m`;
    }

    if (context.type === 'AUTH') {
      const icon = context.success ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m';
      return `\x1b[90m[${timestamp}]\x1b[0m ${icon} \x1b[35mAUTH\x1b[0m ${message}`;
    }

    if (context.type === 'SECURITY') {
      const severityColor = context.severity === 'high' ? '\x1b[31m' : context.severity === 'medium' ? '\x1b[33m' : '\x1b[36m';
      return `\x1b[90m[${timestamp}]\x1b[0m \x1b[31m🛡️\x1b[0m ${severityColor}SECURITY\x1b[0m ${message}`;
    }

    if (context.type === 'PERFORMANCE') {
      const icon = context.duration > 1000 ? '\x1b[31m⚠️\x1b[0m' : '\x1b[32m⚡\x1b[0m';
      return `\x1b[90m[${timestamp}]\x1b[0m ${icon} \x1b[33mPERF\x1b[0m ${message}`;
    }

    if (context.type === 'WEBHOOK') {
      const icon = context.success ? '\x1b[32m📤\x1b[0m' : '\x1b[31m📤\x1b[0m';
      return `\x1b[90m[${timestamp}]\x1b[0m ${icon} \x1b[34mWEBHOOK\x1b[0m ${message}`;
    }

    if (context.type === 'FILE_UPLOAD') {
      return `\x1b[90m[${timestamp}]\x1b[0m \x1b[32m📁\x1b[0m \x1b[36mUPLOAD\x1b[0m ${message}`;
    }

    if (context.type === 'DATABASE') {
      return `\x1b[90m[${timestamp}]\x1b[0m \x1b[35m🗄️\x1b[0m \x1b[35mDB\x1b[0m ${message}`;
    }

    if (context.type === 'DISCORD') {
      return `\x1b[90m[${timestamp}]\x1b[0m \x1b[34m🤖\x1b[0m \x1b[34mDISCORD\x1b[0m ${message}`;
    }

    if (context.type === 'INFO') {
      return `\x1b[90m[${timestamp}]\x1b[0m \x1b[36mℹ️\x1b[0m \x1b[36mINFO\x1b[0m ${message}`;
    }

    // Formato por defecto
    return `\x1b[90m[${timestamp}]\x1b[0m ${message}`;
  }

  private getStatusColor(statusCode?: number): string {
    if (!statusCode) return '\x1b[90m';
    if (statusCode >= 500) return '\x1b[31m'; // Rojo para errores del servidor
    if (statusCode >= 400) return '\x1b[33m'; // Amarillo para errores del cliente
    if (statusCode >= 300) return '\x1b[36m'; // Cian para redirecciones
    if (statusCode >= 200) return '\x1b[32m'; // Verde para éxito
    return '\x1b[90m'; // Gris por defecto
  }

  private formatError(error: Error, context?: LogContext): string {
    const timestamp = new Date().toISOString();
    const contextStr = context ? ` [${JSON.stringify(context)}]` : '';
    return `[${timestamp}]${contextStr} ${error.name}: ${error.message}\nStack: ${error.stack}`;
  }

  error(message: string, trace?: string, context?: string | LogContext): void {
    if (!this.shouldLog(LogLevel.ERROR)) return;

    const logContext = typeof context === 'string' ? { context } : context;
    
    if (trace) {
      console.error(this.formatMessage(`ERROR: ${message}`, logContext));
      console.error(`Trace: ${trace}`);
    } else {
      console.error(this.formatMessage(`ERROR: ${message}`, logContext));
    }
  }

  warn(message: string, context?: string | LogContext): void {
    if (!this.shouldLog(LogLevel.WARN)) return;

    const logContext = typeof context === 'string' ? { context } : context;
    console.warn(this.formatMessage(`WARN: ${message}`, logContext));
  }

  log(message: string, context?: string | LogContext): void {
    if (!this.shouldLog(LogLevel.LOG)) return;

    const logContext = typeof context === 'string' ? { context } : context;
    console.log(this.formatMessage(`LOG: ${message}`, logContext));
  }

  debug(message: string, context?: string | LogContext): void {
    if (!this.shouldLog(LogLevel.DEBUG)) return;

    const logContext = typeof context === 'string' ? { context } : context;
    console.debug(this.formatMessage(`DEBUG: ${message}`, logContext));
  }

  verbose(message: string, context?: string | LogContext): void {
    if (!this.shouldLog(LogLevel.VERBOSE)) return;

    const logContext = typeof context === 'string' ? { context } : context;
    console.log(this.formatMessage(`VERBOSE: ${message}`, logContext));
  }

  // Métodos específicos para diferentes tipos de eventos

  logStartup(appName: string, version: string, port: number): void {
    const banner = `
\x1b[36m╔══════════════════════════════════════════════════════════════╗\x1b[0m
\x1b[36m║\x1b[0m                    \x1b[1m\x1b[32m🌸 ${appName}\x1b[0m                         \x1b[36m║\x1b[0m
\x1b[36m║\x1b[0m                     \x1b[90mVersion ${version}\x1b[0m                      \x1b[36m║\x1b[0m
\x1b[36m╠══════════════════════════════════════════════════════════════╣\x1b[0m
\x1b[36m║\x1b[0m  \x1b[32m✓\x1b[0m Servidor iniciado correctamente                        \x1b[36m║\x1b[0m
\x1b[36m║\x1b[0m  \x1b[32m✓\x1b[0m Puerto: \x1b[1m${port}\x1b[0m                                        \x1b[36m║\x1b[0m
\x1b[36m║\x1b[0m  \x1b[32m✓\x1b[0m URL: \x1b[1m\x1b[4mhttp://localhost:${port}\x1b[0m                    \x1b[36m║\x1b[0m
\x1b[36m║\x1b[0m  \x1b[32m✓\x1b[0m Entorno: \x1b[1m${process.env.NODE_ENV || 'development'}\x1b[0m                           \x1b[36m║\x1b[0m
\x1b[36m╚══════════════════════════════════════════════════════════════╝\x1b[0m
`;
    console.log(banner);
  }

  logRequest(context: LogContext): void {
    // Solo loggear si no es una ruta estática
    if (!this.shouldLog(LogLevel.LOG)) return;
    
    console.log(this.formatMessage('', {
      type: 'REQUEST',
      method: context.method,
      url: context.url,
      ip: context.ip,
      userId: context.userId,
    }));
  }

  logResponse(context: LogContext): void {
    if (!this.shouldLog(LogLevel.LOG)) return;
    
    const isError = context.statusCode && context.statusCode >= 400;
    
    if (isError) {
      console.error(this.formatMessage('', {
        type: 'RESPONSE',
        method: context.method,
        url: context.url,
        statusCode: context.statusCode,
        responseTime: context.responseTime,
        userId: context.userId,
      }));
    } else {
      console.log(this.formatMessage('', {
        type: 'RESPONSE',
        method: context.method,
        url: context.url,
        statusCode: context.statusCode,
        responseTime: context.responseTime,
        userId: context.userId,
      }));
    }
  }

  logDatabaseQuery(query: string, duration: number, context?: LogContext): void {
    this.debug(`Database Query: ${query} (${duration}ms)`, {
      type: 'DATABASE',
      duration,
      ...context,
    });
  }

  logAuthentication(userId: string, action: string, success: boolean, context?: LogContext): void {
    const message = `Authentication ${action}: ${success ? 'SUCCESS' : 'FAILED'} for user ${userId}`;
    
    if (success) {
      this.log(message, {
        type: 'AUTH',
        userId,
        action,
        success,
        ...context,
      });
    } else {
      this.warn(message, {
        type: 'AUTH',
        userId,
        action,
        success,
        ...context,
      });
    }
  }

  logWebhook(type: string, success: boolean, context?: LogContext): void {
    const message = `Webhook ${type}: ${success ? 'SUCCESS' : 'FAILED'}`;
    
    if (success) {
      this.log(message, {
        type: 'WEBHOOK',
        webhookType: type,
        success,
        ...context,
      });
    } else {
      this.error(message, undefined, {
        type: 'WEBHOOK',
        webhookType: type,
        success,
        ...context,
      });
    }
  }

  logFileUpload(filename: string, size: number, userId?: string, context?: LogContext): void {
    this.log(`File uploaded: ${filename} (${size} bytes)`, {
      type: 'FILE_UPLOAD',
      filename,
      size,
      userId,
      ...context,
    });
  }

  logSecurityEvent(event: string, severity: 'low' | 'medium' | 'high', context?: LogContext): void {
    const message = `Security Event [${severity.toUpperCase()}]: ${event}`;
    
    switch (severity) {
      case 'high':
        this.error(message, undefined, {
          type: 'SECURITY',
          severity,
          ...context,
        });
        break;
      case 'medium':
        this.warn(message, {
          type: 'SECURITY',
          severity,
          ...context,
        });
        break;
      default:
        this.log(message, {
          type: 'SECURITY',
          severity,
          ...context,
        });
    }
  }

  logException(error: Error, context?: LogContext): void {
    this.error(this.formatError(error, context));
  }

  logPerformance(operation: string, duration: number, context?: LogContext): void {
    const level = duration > 1000 ? 'warn' : 'debug';
    const message = `Performance: ${operation} took ${duration}ms`;
    
    if (level === 'warn') {
      this.warn(message, {
        type: 'PERFORMANCE',
        operation,
        duration,
        ...context,
      });
    } else {
      this.debug(message, {
        type: 'PERFORMANCE',
        operation,
        duration,
        ...context,
      });
    }
  }

  logDiscord(message: string, context?: LogContext): void {
    console.log(this.formatMessage(message, {
      type: 'DISCORD',
      ...context,
    }));
  }
}