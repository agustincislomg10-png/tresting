import { IsOptional, IsString } from 'class-validator';

// Limitar actualización a campos seguros y no sensibles
export class UpdateUserDto {
  @IsOptional()
  @IsString()
  username?: string;

  @IsOptional()
  @IsString()
  avatar?: string;
}
