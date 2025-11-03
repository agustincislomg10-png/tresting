import { Controller, Sse, Req, Headers } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { RoleEventsService } from './role-events.service';
import { Subject } from 'rxjs';
import { SessionInvalidationService } from './session-invalidation.service';

@Controller('events')
export class EventsController {
  constructor(
    private readonly jwtService: JwtService,
    private readonly roleEventsService: RoleEventsService,
    private readonly sessionInvalidationService: SessionInvalidationService,
  ) {}

  @Sse('role-updates')
  sse(@Req() req: Request, @Headers('authorization') authHeader?: string) {
    // Preferir Authorization: Bearer <token>; fallback a query ?token=
    const bearer = (authHeader || '').startsWith('Bearer ')
      ? (authHeader || '').substring(7)
      : (req.query['token'] as string | undefined);

    if (!bearer) {
      const empty = new Subject<any>();
      setTimeout(() => empty.complete(), 0);
      return empty.asObservable();
    }

    try {
      const decoded = this.jwtService.verify(bearer);
      const userId = decoded.sub as string;
      return this.roleEventsService.subscribeUser(userId);
    } catch {}

    const empty = new Subject<any>();
    setTimeout(() => empty.complete(), 0);
    return empty.asObservable();
  }

  @Sse('session-invalidation')
  sessionInvalidation(@Req() req: Request, @Headers('authorization') authHeader?: string) {
    const bearer = (authHeader || '').startsWith('Bearer ')
      ? (authHeader || '').substring(7)
      : (req.query['token'] as string | undefined);

    if (!bearer) {
      const empty = new Subject<any>();
      setTimeout(() => empty.complete(), 0);
      return empty.asObservable();
    }

    try {
      const decoded = this.jwtService.verify(bearer);
      const userId = decoded.sub as string;
      return this.sessionInvalidationService.subscribeUser(userId);
    } catch {}

    const empty = new Subject<any>();
    setTimeout(() => empty.complete(), 0);
    return empty.asObservable();
  }
}