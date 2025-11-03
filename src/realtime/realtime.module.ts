import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { EventsController } from './events.controller';
import { RoleEventsService } from './role-events.service';
import { SessionInvalidationService } from './session-invalidation.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || 'default-secret',
        signOptions: {
          expiresIn: (configService.get<string>('JWT_EXPIRES_IN') || '7d') as any,
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [EventsController],
  providers: [RoleEventsService, SessionInvalidationService],
  exports: [RoleEventsService, SessionInvalidationService],
})
export class RealtimeModule {}