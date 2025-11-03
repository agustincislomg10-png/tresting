import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-discord';
import { AuthService } from '../auth.service';

@Injectable()
export class DiscordStrategy extends PassportStrategy(Strategy, 'discord') {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    const port = configService.get('PORT') || '3000';
    super({
      clientID: configService.get('DISCORD_CLIENT_ID') || '',
      clientSecret: configService.get('DISCORD_CLIENT_SECRET') || '',
      // Usar un callback propio del backend para el flujo con guard
      callbackURL: configService.get('DISCORD_CALLBACK_URL') || `http://localhost:${port}/api/auth/discord/callback`,
      scope: ['identify', 'email', 'guilds'],
    });
  }

  async validate(accessToken: string, refreshToken: string, profile: any) {
    const { id, username, email, avatar } = profile;
    
    const user = await this.authService.validateDiscordUser({
      discordId: id,
      username,
      email,
      avatar,
      accessToken,
      refreshToken,
    });

    return user;
  }
}