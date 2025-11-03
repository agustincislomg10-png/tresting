import { IsString, IsObject, IsOptional, IsBoolean, IsEnum } from 'class-validator';

export enum FormType {
  STAFF = 'STAFF',
  MEDIA = 'MEDIA',
  BAN_APPEAL = 'BAN_APPEAL',
  REPORT = 'REPORT',
}

export class CreateFormDto {
  @IsEnum(FormType)
  type: FormType;

  @IsObject()
  questions: any; // Array de objetos de preguntas

  @IsOptional()
  @IsBoolean()
  active?: boolean = true;
}

export class SubmitApplicationDto {
  @IsString()
  formId: string;

  @IsObject()
  responses: any; // Respuestas del formulario
}

export class ReviewApplicationDto {
  @IsEnum(['RESOLVED', 'REJECTED'])
  status: 'RESOLVED' | 'REJECTED';

  @IsOptional()
  @IsString()
  reviewNotes?: string;

  @IsOptional()
  @IsString()
  rank?: string; // Solo para aplicaciones de media
}