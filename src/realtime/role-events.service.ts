import { Injectable } from '@nestjs/common';
import { Subject } from 'rxjs';

@Injectable()
export class RoleEventsService {
  private subjects = new Map<string, Subject<any>>();

  subscribeUser(userId: string) {
    let subject = this.subjects.get(userId);
    if (!subject) {
      subject = new Subject<any>();
      this.subjects.set(userId, subject);
    }
    return subject.asObservable();
  }

  publishRoleChange(userId: string, payload: any) {
    const subject = this.subjects.get(userId);
    if (subject) {
      subject.next({ data: JSON.stringify({ type: 'roleChange', payload }) });
    }
  }
}