import { IsString, IsEmail, IsOptional, IsBoolean } from 'class-validator';

export class CreateUserDto {
  @IsString()
  discordId: string;

  @IsString()
  username: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  // Alinear con el esquema y uso del resto del código: 'roles'
  @IsOptional()
  @IsString()
  roles?: string = 'USER';

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}