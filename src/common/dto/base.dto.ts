import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsInt, Min, Max, IsString } from 'class-validator';
import { PAGINATION } from '../constants/app.constants';

/**
 * DTO base para respuestas de la API
 */
export class BaseResponseDto<T> {
  @ApiProperty({ description: 'Código de estado HTTP' })
  statusCode: number;

  @ApiProperty({ description: 'Mensaje de respuesta' })
  message: string;

  @ApiProperty({ description: 'Datos de respuesta' })
  data: T;

  @ApiProperty({ description: 'Timestamp de la respuesta' })
  timestamp: string;

  @ApiProperty({ description: 'Ruta de la petición' })
  path: string;
}

/**
 * DTO para paginación
 */
export class PaginationDto {
  @ApiPropertyOptional({
    description: 'Número de página',
    minimum: 1,
    default: PAGINATION.DEFAULT_PAGE,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La página debe ser un número entero' })
  @Min(1, { message: 'La página debe ser mayor a 0' })
  page?: number = PAGINATION.DEFAULT_PAGE;

  @ApiPropertyOptional({
    description: 'Número de elementos por página',
    minimum: 1,
    maximum: PAGINATION.MAX_LIMIT,
    default: PAGINATION.DEFAULT_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El límite debe ser un número entero' })
  @Min(1, { message: 'El límite debe ser mayor a 0' })
  @Max(PAGINATION.MAX_LIMIT, { message: `El límite no puede ser mayor a ${PAGINATION.MAX_LIMIT}` })
  limit?: number = PAGINATION.DEFAULT_LIMIT;
}

/**
 * DTO para respuestas paginadas
 */
export class PaginatedResponseDto<T> {
  @ApiProperty({ description: 'Datos paginados' })
  data: T[];

  @ApiProperty({ description: 'Información de paginación' })
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    nextPage: number | null;
    prevPage: number | null;
  };
}

/**
 * DTO para búsqueda
 */
export class SearchDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Término de búsqueda',
    example: 'ejemplo',
  })
  @IsOptional()
  @IsString({ message: 'El término de búsqueda debe ser una cadena de texto' })
  search?: string;

  @ApiPropertyOptional({
    description: 'Campo por el cual ordenar',
    example: 'createdAt',
  })
  @IsOptional()
  @IsString({ message: 'El campo de ordenamiento debe ser una cadena de texto' })
  sortBy?: string;

  @ApiPropertyOptional({
    description: 'Dirección del ordenamiento',
    enum: ['asc', 'desc'],
    default: 'desc',
  })
  @IsOptional()
  @IsString({ message: 'La dirección de ordenamiento debe ser una cadena de texto' })
  sortOrder?: 'asc' | 'desc' = 'desc';
}

/**
 * DTO para respuesta de error
 */
export class ErrorResponseDto {
  @ApiProperty({ description: 'Código de estado HTTP' })
  statusCode: number;

  @ApiProperty({ description: 'Mensaje de error' })
  message: string | string[];

  @ApiProperty({ description: 'Tipo de error' })
  error: string;

  @ApiProperty({ description: 'Timestamp del error' })
  timestamp: string;

  @ApiProperty({ description: 'Ruta donde ocurrió el error' })
  path: string;

  @ApiPropertyOptional({ description: 'Detalles adicionales del error' })
  details?: any;
}

/**
 * DTO para respuesta de éxito simple
 */
export class SuccessResponseDto {
  @ApiProperty({ description: 'Indica si la operación fue exitosa' })
  success: boolean;

  @ApiProperty({ description: 'Mensaje de éxito' })
  message: string;
}

/**
 * DTO base para entidades con timestamps
 */
export class BaseEntityDto {
  @ApiProperty({ description: 'ID único del recurso' })
  id: string;

  @ApiProperty({ description: 'Fecha de creación' })
  createdAt: Date;

  @ApiProperty({ description: 'Fecha de última actualización' })
  updatedAt: Date;
}

/**
 * DTO para filtros de fecha
 */
export class DateFilterDto {
  @ApiPropertyOptional({
    description: 'Fecha de inicio para filtrar',
    type: 'string',
    format: 'date-time',
  })
  @IsOptional()
  @Type(() => Date)
  startDate?: Date;

  @ApiPropertyOptional({
    description: 'Fecha de fin para filtrar',
    type: 'string',
    format: 'date-time',
  })
  @IsOptional()
  @Type(() => Date)
  endDate?: Date;
}

/**
 * DTO para parámetros de ID
 */
export class IdParamDto {
  @ApiProperty({
    description: 'ID del recurso',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString({ message: 'El ID debe ser una cadena de texto' })
  id: string;
}