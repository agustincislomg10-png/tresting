import { Module, Global } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE, APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { HttpExceptionFilter } from './filters/http-exception.filter';
import { TransformInterceptor } from './interceptors/transform.interceptor';
import { CustomValidationPipe } from './pipes/validation.pipe';
import { RolesGuard, PermissionsGuard } from './guards/roles.guard';
import { AppConfigService } from './config/app.config';
import { AppLoggerService } from './services/logger.service';

// Exportar utilidades y constantes para uso en toda la aplicación
export * from './constants/app.constants';
export * from './utils/common.utils';
export * from './dto/base.dto';
export * from './decorators/validation.decorators';
export * from './config/app.config';
export * from './services/logger.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
    {
      provide: APP_PIPE,
      useClass: CustomValidationPipe,
    },
    // Removed global guards - they should be applied at controller level
    // {
    //   provide: APP_GUARD,
    //   useClass: RolesGuard,
    // },
    // {
    //   provide: APP_GUARD,
    //   useClass: PermissionsGuard,
    // },
    AppConfigService,
    AppLoggerService,
  ],
  exports: [
    AppConfigService,
    AppLoggerService,
  ],
})
export class CommonModule {}