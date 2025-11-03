import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DiscordBotService } from './discord-bot.service';
import { AppLoggerService } from '../common/services/logger.service';
import { UsersModule } from '../users/users.module';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [ConfigModule, UsersModule, RealtimeModule],
  providers: [DiscordBotService, AppLoggerService],
  exports: [DiscordBotService],
})
export class DiscordModule {}