import { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    discordId: string;
    username: string;
    discriminator: string;
    avatar?: string;
    roles: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  };
}