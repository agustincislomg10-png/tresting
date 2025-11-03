import { Injectable } from '@nestjs/common';
import { Subject } from 'rxjs';

@Injectable()
export class SessionInvalidationService {
  private subjects = new Map<string, Subject<any>>();
  private invalidatedUsers = new Map<string, { reason: string; timestamp: string }>();

  subscribeUser(userId: string) {
    let subject = this.subjects.get(userId);
    if (!subject) {
      subject = new Subject<any>();
      this.subjects.set(userId, subject);
    }
    // Si el usuario ya está invalidado antes de suscribirse, emitir inmediatamente
    const pending = this.invalidatedUsers.get(userId);
    if (pending) {
      setTimeout(() => {
        subject!.next({
          data: JSON.stringify({
            type: 'sessionInvalidated',
            payload: {
              userId,
              reason: pending.reason,
              timestamp: pending.timestamp,
            },
          }),
        });
      }, 0);
      // Opcional: limpiar la marca para evitar emisiones duplicadas en futuras suscripciones
      this.invalidatedUsers.delete(userId);
    }
    return subject.asObservable();
  }

  invalidateUserSessions(userId: string, reason: string = 'role_loss') {
    const timestamp = new Date().toISOString();
    // Guardar estado de invalidación por si no hay suscriptores aún
    this.invalidatedUsers.set(userId, { reason, timestamp });
    const subject = this.subjects.get(userId);
    if (subject) {
      subject.next({
        data: JSON.stringify({
          type: 'sessionInvalidated',
          payload: {
            userId,
            reason,
            timestamp,
          },
        }),
      });
    }
  }
}