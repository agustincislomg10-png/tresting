import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AppLoggerService } from './common/services/logger.service';
import { AppConfigService } from './common/config/app.config';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: false, // Deshabilitamos el logger por defecto
  });
  
  // Obtenemos nuestro logger personalizado
  const logger = app.get(AppLoggerService);

  // Configuración del prefijo global de la API
  app.setGlobalPrefix('api');

  // Configuración de CORS (soporta múltiples orígenes separados por coma)
  const appConfig = app.get(AppConfigService);
  const corsOriginEnv = appConfig.server.corsOrigin;
  const corsOrigins = (corsOriginEnv || '').split(',').map((o) => o.trim()).filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // Seguridad con Helmet (cabeceras HTTP)
  app.use(
    helmet({
      contentSecurityPolicy: false, // Deshabilitamos CSP por compatibilidad con entorno de desarrollo/Swagger
      crossOriginResourcePolicy: { policy: 'cross-origin' }, // Permitir servir imágenes/archivos a frontend
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );

  // Configuración global de validación
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Configuración de Swagger
  const port = appConfig.server.port;
  const config = new DocumentBuilder()
    .setTitle('Florus Network API')
    .setDescription('API para la plataforma web de Florus Network')
    .setVersion('1.0')
    .addTag('auth', 'Autenticación y autorización')
    .addTag('users', 'Gestión de usuarios')
    .addTag('forms', 'Formularios dinámicos')
    .addTag('tickets', 'Sistema de tickets')
    .addTag('posts', 'Sistema de posts del foro')
    .addTag('upload', 'Subida de archivos')
    .addTag('webhooks', 'Webhooks de Discord')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addServer(`http://localhost:${port}`, 'Desarrollo')
    .addServer('https://api.florusnetwork.com', 'Producción')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
    customSiteTitle: 'Florus Network API Documentation',
    customfavIcon: '/favicon.ico',
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info .title { color: #3b82f6 }
    `,
  });

  // Configuración del puerto
  await app.listen(port);

  // Mostrar banner de inicio
  logger.logStartup('Florus Network API', '1.0.0', Number(port));
  
  // Información adicional
  logger.log(`📚 Documentación: \x1b[1m\x1b[4mhttp://localhost:${port}/api/docs\x1b[0m`, { type: 'INFO' });
  logger.log(`🌐 CORS habilitado para: \x1b[1m${corsOriginEnv}\x1b[0m`, { type: 'INFO' });
}

bootstrap();
