import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  Get,
  Param,
  Res,
  BadRequestException,
  Header,
} from '@nestjs/common';
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiBearerAuth, 
  ApiParam,
  ApiConsumes,
  ApiBody 
} from '@nestjs/swagger';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { UploadService } from './upload.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import * as path from 'path';
import * as fs from 'fs';

@ApiTags('upload')
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  // Subir una sola imagen
  @Post('image')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  @ApiBearerAuth('JWT-auth')
  @Header('Content-Type', 'application/json')
  @ApiOperation({ 
    summary: 'Subir una imagen',
    description: 'Sube una sola imagen al servidor'
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Archivo de imagen',
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Imagen subida exitosamente' })
  @ApiResponse({ status: 400, description: 'No se proporcionó archivo o formato inválido' })
  @ApiResponse({ status: 401, description: 'No autorizado' })
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No se proporcionó ningún archivo');
    }

    const imageUrl = await this.uploadService.uploadImage(file, 'images');
    
    return {
      message: 'Imagen subida correctamente',
      url: imageUrl,
    };
  }

  // Subir múltiples imágenes
  @Post('images')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FilesInterceptor('files', 10))
  @Header('Content-Type', 'application/json')
  async uploadImages(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No se proporcionaron archivos');
    }

    const imageUrls = await this.uploadService.uploadMultipleImages(files, 'images');
    
    return {
      message: 'Imágenes subidas correctamente',
      urls: imageUrls,
    };
  }

  // Subir avatar de usuario
  @Post('avatar')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  @Header('Content-Type', 'application/json')
  async uploadAvatar(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No se proporcionó ningún archivo');
    }

    const avatarUrl = await this.uploadService.uploadImage(file, 'avatars');
    
    return {
      message: 'Avatar subido correctamente',
      url: avatarUrl,
    };
  }

  // Servir archivos estáticos
  @Get(':subfolder/:filename')
  async serveFile(
    @Param('subfolder') subfolder: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    const allowedSubfolders = ['images', 'avatars'];
    
    if (!allowedSubfolders.includes(subfolder)) {
      return res.status(404).send('Carpeta no encontrada');
    }

    const filePath = path.join(process.cwd(), 'uploads', subfolder, filename);

    try {
      // Verificar que el archivo existe
      if (!fs.existsSync(filePath)) {
        return res.status(404).send('Archivo no encontrado');
      }

      // Obtener información del archivo
      const fileInfo = this.uploadService.getFileInfo(`/uploads/${subfolder}/${filename}`);
      
      if (!fileInfo.exists) {
        return res.status(404).send('Archivo no encontrado');
      }

      // Configurar headers apropiados
      res.setHeader('Content-Type', fileInfo.mimeType || 'application/octet-stream');
      res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache por 1 año
      
      // Enviar el archivo
      return res.sendFile(filePath);
    } catch (error) {
      console.error('Error al servir archivo:', error);
      return res.status(500).send('Error interno del servidor');
    }
  }

  // Endpoint para limpiar archivos temporales (solo para administradores)
  @Post('cleanup')
  @UseGuards(JwtAuthGuard)
  async cleanupTempFiles() {
    await this.uploadService.cleanupTempFiles();
    
    return {
      message: 'Archivos temporales limpiados correctamente',
    };
  }
}
