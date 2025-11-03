import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateFormDto, SubmitApplicationDto, ReviewApplicationDto, FormType } from './dto/create-form.dto';
import { UpdateFormDto } from './dto/update-form.dto';
import { ApplicationStatus } from '@prisma/client';

@Injectable()
export class FormsService {
  constructor(private databaseService: DatabaseService) {}

  // Gestión de formularios
  async createForm(createFormDto: CreateFormDto) {
    return await this.databaseService.applicationForm.create({
      data: createFormDto,
    });
  }

  async findAllForms() {
    return await this.databaseService.applicationForm.findMany({
      where: { active: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findFormById(id: string) {
    const form = await this.databaseService.applicationForm.findUnique({
      where: { id },
    });

    if (!form) {
      throw new NotFoundException(`Formulario con ID ${id} no encontrado`);
    }

    return form;
  }

  async updateForm(id: string, updateFormDto: UpdateFormDto) {
    await this.findFormById(id);
    
    return await this.databaseService.applicationForm.update({
      where: { id },
      data: updateFormDto,
    });
  }

  async deleteForm(id: string) {
    await this.findFormById(id);
    
    return await this.databaseService.applicationForm.delete({
      where: { id },
    });
  }

  // Envío de aplicaciones
  async submitApplication(userId: string, submitApplicationDto: SubmitApplicationDto) {
    const { formId, responses } = submitApplicationDto;
    
    const form = await this.findFormById(formId);
    
    // Verificar si el usuario ya tiene una aplicación pendiente para este formulario
    const existingApplication = await this.checkExistingApplication(userId, form.type);
    if (existingApplication) {
      throw new BadRequestException('Ya tienes una aplicación pendiente para este tipo de formulario');
    }

    // Crear la aplicación según el tipo
    switch (form.type) {
      case FormType.STAFF:
        return await this.databaseService.staffApplication.create({
          data: {
            userId,
            responses,
            status: ApplicationStatus.PENDING,
          },
        });

      case FormType.MEDIA:
        return await this.databaseService.mediaApplication.create({
          data: {
            userId,
            responses,
            status: ApplicationStatus.PENDING,
          },
        });

      case FormType.BAN_APPEAL:
        return await this.databaseService.banAppeal.create({
          data: {
            userId,
            responses,
            status: ApplicationStatus.PENDING,
          },
        });

      case FormType.REPORT:
        return await this.databaseService.report.create({
          data: {
            userId,
            responses,
            status: ApplicationStatus.PENDING,
          },
        });

      default:
        throw new BadRequestException('Tipo de formulario no válido');
    }
  }

  // Revisión de aplicaciones
  async reviewApplication(applicationId: string, reviewerId: string, reviewData: ReviewApplicationDto, applicationType: FormType) {
    const { status } = reviewData;

    switch (applicationType) {
      case FormType.STAFF:
        return await this.databaseService.staffApplication.update({
          where: { id: applicationId },
          data: {
            status,
          },
        });

      case FormType.MEDIA:
        return await this.databaseService.mediaApplication.update({
          where: { id: applicationId },
          data: {
            status,
          },
        });

      case FormType.BAN_APPEAL:
        return await this.databaseService.banAppeal.update({
          where: { id: applicationId },
          data: {
            status,
          },
        });

      case FormType.REPORT:
        return await this.databaseService.report.update({
          where: { id: applicationId },
          data: {
            status,
          },
        });

      default:
        throw new BadRequestException('Tipo de aplicación no válido');
    }
  }

  // Obtener aplicaciones
  async getApplicationsByUser(userId: string) {
    const [staffApps, mediaApps, banAppeals] = await Promise.all([
      this.databaseService.staffApplication.findMany({
        where: { userId },
        include: { user: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.databaseService.mediaApplication.findMany({
        where: { userId },
        include: { user: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.databaseService.banAppeal.findMany({
        where: { userId },
        include: { user: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      staff: staffApps,
      media: mediaApps,
      banAppeals,
    };
  }

  async getAllApplications(type?: FormType) {
    console.log('🔍 getAllApplications called with type:', type);
    
    if (type) {
      switch (type) {
        case FormType.STAFF:
          const staffApps = await this.databaseService.staffApplication.findMany({
            include: { user: true },
            orderBy: { createdAt: 'desc' },
          });
          console.log('📊 Staff applications found:', staffApps.length);
          return staffApps;

        case FormType.MEDIA:
          const mediaApps = await this.databaseService.mediaApplication.findMany({
            include: { user: true },
            orderBy: { createdAt: 'desc' },
          });
          console.log('📊 Media applications found:', mediaApps.length);
          return mediaApps;

        case FormType.BAN_APPEAL:
          const banAppeals = await this.databaseService.banAppeal.findMany({
            include: { user: true },
            orderBy: { createdAt: 'desc' },
          });
          console.log('📊 Ban appeals found:', banAppeals.length);
          return banAppeals;

        case FormType.REPORT:
          const reports = await this.databaseService.report.findMany({
            include: { user: true },
            orderBy: { createdAt: 'desc' },
          });
          console.log('📊 Reports found:', reports.length);
          return reports;
      }
    }

    // Retornar todas las aplicaciones si no se especifica tipo
    const [staffApps, mediaApps, banAppeals, reports] = await Promise.all([
      this.databaseService.staffApplication.findMany({
        include: { user: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.databaseService.mediaApplication.findMany({
        include: { user: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.databaseService.banAppeal.findMany({
        include: { user: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.databaseService.report.findMany({
        include: { user: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    console.log('📊 All applications found:');
    console.log('  - Staff:', staffApps.length);
    console.log('  - Media:', mediaApps.length);
    console.log('  - Ban Appeals:', banAppeals.length);
    console.log('  - Reports:', reports.length);

    const result = {
      staff: staffApps,
      media: mediaApps,
      banAppeals,
      reports,
    };

    console.log('📦 Returning result:', JSON.stringify(result, null, 2));
    return result;
  }

  private async checkExistingApplication(userId: string, formType: string) {
    switch (formType) {
      case FormType.STAFF:
        return await this.databaseService.staffApplication.findFirst({
          where: { userId, status: ApplicationStatus.PENDING },
        });

      case FormType.MEDIA:
        return await this.databaseService.mediaApplication.findFirst({
          where: { userId, status: ApplicationStatus.PENDING },
        });

      case FormType.BAN_APPEAL:
        return await this.databaseService.banAppeal.findFirst({
          where: { userId, status: ApplicationStatus.PENDING },
        });

      case FormType.REPORT:
        return await this.databaseService.report.findFirst({
          where: { userId, status: ApplicationStatus.PENDING },
        });

      default:
        return null;
    }
  }
}
