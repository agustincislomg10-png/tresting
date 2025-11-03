import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UploadService {
  private readonly uploadPath: string;
  private readonly maxFileSize: number; // configurable via env MAX_FILE_SIZE
  private readonly allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
  ];

  constructor(private readonly configService: ConfigService) {
    this.uploadPath = this.configService.get<string>('UPLOAD_PATH') || path.join(process.cwd(), 'uploads');
    this.maxFileSize = parseInt(this.configService.get<string>('MAX_FILE_SIZE') || `${5 * 1024 * 1024}`, 10);
    this.ensureUploadDirectory();
  }

  private ensureUploadDirectory() {
    if (!fs.existsSync(this.uploadPath)) {
      fs.mkdirSync(this.uploadPath, { recursive: true });
    }

    // Crear subdirectorios
    const subdirs = ['images', 'avatars', 'temp'];
    subdirs.forEach(subdir => {
      const subdirPath = path.join(this.uploadPath, subdir);
      if (!fs.existsSync(subdirPath)) {
        fs.mkdirSync(subdirPath, { recursive: true });
      }
    });
  }

  async uploadImage(file: Express.Multer.File, subfolder: string = 'images'): Promise<string> {
    this.validateFile(file);

    const fileExtension = path.extname(file.originalname);
    const fileName = `${uuidv4()}${fileExtension}`;
    const filePath = path.join(this.uploadPath, subfolder, fileName);

    try {
      await fs.promises.writeFile(filePath, file.buffer);
      
      // Retornar la URL relativa
      return `/uploads/${subfolder}/${fileName}`;
    } catch (error) {
      throw new BadRequestException('Error al guardar el archivo');
    }
  }

  async uploadMultipleImages(files: Express.Multer.File[], subfolder: string = 'images'): Promise<string[]> {
    if (!files || files.length === 0) {
      return [];
    }

    if (files.length > 10) {
      throw new BadRequestException('Máximo 10 imágenes permitidas');
    }

    const uploadPromises = files.map(file => this.uploadImage(file, subfolder));
    return await Promise.all(uploadPromises);
  }

  async deleteFile(filePath: string): Promise<void> {
    try {
      // Remover el prefijo /uploads/ si existe
      const cleanPath = filePath.replace(/^\/uploads\//, '');
      const fullPath = path.join(this.uploadPath, cleanPath);

      if (fs.existsSync(fullPath)) {
        await fs.promises.unlink(fullPath);
      }
    } catch (error) {
      console.error('Error al eliminar archivo:', error);
    }
  }

  async deleteMultipleFiles(filePaths: string[]): Promise<void> {
    if (!filePaths || filePaths.length === 0) {
      return;
    }

    const deletePromises = filePaths.map(filePath => this.deleteFile(filePath));
    await Promise.all(deletePromises);
  }

  private validateFile(file: Express.Multer.File): void {
    if (!file) {
      throw new BadRequestException('No se proporcionó ningún archivo');
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException('El archivo es demasiado grande. Máximo 5MB');
    }

    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Tipo de archivo no permitido. Solo se permiten imágenes');
    }
  }

  getFileInfo(filePath: string): { exists: boolean; size?: number; mimeType?: string } {
    try {
      const cleanPath = filePath.replace(/^\/uploads\//, '');
      const fullPath = path.join(this.uploadPath, cleanPath);

      if (!fs.existsSync(fullPath)) {
        return { exists: false };
      }

      const stats = fs.statSync(fullPath);
      const extension = path.extname(fullPath).toLowerCase();
      
      let mimeType = 'application/octet-stream';
      switch (extension) {
        case '.jpg':
        case '.jpeg':
          mimeType = 'image/jpeg';
          break;
        case '.png':
          mimeType = 'image/png';
          break;
        case '.gif':
          mimeType = 'image/gif';
          break;
        case '.webp':
          mimeType = 'image/webp';
          break;
      }

      return {
        exists: true,
        size: stats.size,
        mimeType,
      };
    } catch (error) {
      return { exists: false };
    }
  }

  async cleanupTempFiles(): Promise<void> {
    const tempPath = path.join(this.uploadPath, 'temp');
    const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);

    try {
      const files = await fs.promises.readdir(tempPath);
      
      for (const file of files) {
        const filePath = path.join(tempPath, file);
        const stats = await fs.promises.stat(filePath);
        
        if (stats.mtime.getTime() < oneDayAgo) {
          await fs.promises.unlink(filePath);
        }
      }
    } catch (error) {
      console.error('Error al limpiar archivos temporales:', error);
    }
  }
}
