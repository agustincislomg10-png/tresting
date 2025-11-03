import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { PrismaClientKnownRequestError, PrismaClientValidationError, PrismaClientInitializationError } from '@prisma/client/runtime/library';
import { AppLoggerService } from '../services/logger.service';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    discordId: string;
    username: string;
    role: string;
  };
  requestId?: string;
}

@Injectable()
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: AppLoggerService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<AuthenticatedRequest>();

    let status: number;
    let message: string | string[];
    let error: string;
    let details: any = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || exception.message;
        error = responseObj.error || exception.name;
        details = responseObj.details;
      } else {
        message = exceptionResponse as string;
        error = exception.name;
      }
    } else if (exception instanceof PrismaClientKnownRequestError) {
      status = HttpStatus.BAD_REQUEST;
      error = 'Database Error';
      details = {
        code: exception.code,
        meta: exception.meta,
      };
      
      switch (exception.code) {
        case 'P2002':
          message = 'Ya existe un registro con estos datos únicos';
          break;
        case 'P2025':
          message = 'Registro no encontrado';
          status = HttpStatus.NOT_FOUND;
          break;
        case 'P2003':
          message = 'Violación de restricción de clave foránea';
          break;
        case 'P2014':
          message = 'Los datos proporcionados violan una restricción';
          break;
        case 'P2016':
          message = 'Error en la consulta de la base de datos';
          break;
        case 'P2021':
          message = 'La tabla no existe en la base de datos';
          status = HttpStatus.INTERNAL_SERVER_ERROR;
          break;
        case 'P2022':
          message = 'La columna no existe en la base de datos';
          status = HttpStatus.INTERNAL_SERVER_ERROR;
          break;
        default:
          message = 'Error en la base de datos';
      }
    } else if (exception instanceof PrismaClientValidationError) {
      status = HttpStatus.BAD_REQUEST;
      error = 'Validation Error';
      message = 'Error de validación en los datos proporcionados';
      details = {
        type: 'PrismaClientValidationError',
      };
    } else if (exception instanceof PrismaClientInitializationError) {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      error = 'Database Connection Error';
      message = 'Error de conexión con la base de datos';
      details = {
        type: 'PrismaClientInitializationError',
      };
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      error = 'Internal Server Error';
      message = 'Ha ocurrido un error interno del servidor';
      
      if (exception instanceof Error) {
        details = {
          name: exception.name,
          message: exception.message,
        };
      }
    }

    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      error,
      ...(details && { details }),
    };

    // Log del error con contexto mejorado
    const logContext = {
      requestId: request.requestId,
      userId: request.user?.id,
      method: request.method,
      url: request.url,
      statusCode: status,
      ip: request.ip,
      userAgent: request.get('User-Agent'),
    };

    if (exception instanceof Error) {
      this.logger.logException(exception, logContext);
    } else {
      this.logger.error(
        `Unhandled exception: ${String(exception)}`,
        undefined,
        logContext
      );
    }

    // Log de eventos de seguridad para ciertos errores
    if (status === HttpStatus.UNAUTHORIZED || status === HttpStatus.FORBIDDEN) {
      this.logger.logSecurityEvent(
        `Access denied: ${request.method} ${request.url}`,
        'medium',
        logContext
      );
    }

    response.status(status).json(errorResponse);
  }
}