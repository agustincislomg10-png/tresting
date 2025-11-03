export class ApplicationForm {
  id: string;
  type: string; // 'STAFF', 'MEDIA', 'BAN_APPEAL'
  title: string;
  description: string;
  fields: any; // JSON con la estructura del formulario
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class StaffApplication {
  id: string;
  userId: string;
  formId: string;
  responses: any; // JSON con las respuestas
  status: string; // 'PENDING', 'APPROVED', 'REJECTED'
  reviewedBy?: string;
  reviewedAt?: Date;
  reviewNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class MediaApplication {
  id: string;
  userId: string;
  formId: string;
  responses: any;
  status: string;
  reviewedBy?: string;
  reviewedAt?: Date;
  reviewNotes?: string;
  rank?: string; // 'YOUTUBER', 'STREAMER', 'TIKTOKER'
  createdAt: Date;
  updatedAt: Date;
}

export class BanAppeal {
  id: string;
  userId: string;
  formId: string;
  responses: any;
  status: string;
  reviewedBy?: string;
  reviewedAt?: Date;
  reviewNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}