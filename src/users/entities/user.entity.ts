export class User {
  id: string;
  discordId: string;
  username: string;
  email: string;
  avatar?: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLogin?: Date;
}