import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { FormsModule } from './forms/forms.module';
import { TicketsModule } from './tickets/tickets.module';
import { PostsModule } from './posts/posts.module';
import { UsersModule } from './users/users.module';
import { UploadModule } from './upload/upload.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { CommonModule } from './common/common.module';
import { DiscordModule } from './discord/discord.module';
import { LoggerMiddleware } from './common/middleware/logger.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRootAsync({
      useFactory: async (configService: ConfigService) => {
        const ttl = parseInt(configService.get<string>('THROTTLE_TTL') || '60000', 10) || 60000;
        const limit = parseInt(configService.get<string>('THROTTLE_LIMIT') || '10', 10) || 10;
        return [
          {
            ttl,
            limit,
          },
        ];
      },
      inject: [ConfigService],
    }),
    CommonModule,
    DatabaseModule,
    AuthModule,
    FormsModule,
    TicketsModule,
    PostsModule,
    UsersModule,
    UploadModule,
    WebhooksModule,
    DiscordModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
