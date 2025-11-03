export class Ticket {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string; // 'SUPPORT', 'BUG_REPORT', 'FEATURE_REQUEST', 'OTHER'
  priority: string; // 'LOW', 'MEDIUM', 'HIGH', 'URGENT'
  status: string; // 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'
  assignedTo?: string;
  createdAt: Date;
  updatedAt: Date;
  closedAt?: Date;
}

export class TicketComment {
  id: string;
  ticketId: string;
  userId: string;
  content: string;
  isInternal: boolean; // Solo visible para staff
  createdAt: Date;
  updatedAt: Date;
}