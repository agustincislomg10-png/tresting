import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiBearerAuth, 
  ApiParam,
  ApiQuery,
  ApiBody 
} from '@nestjs/swagger';
import { FormsService } from './forms.service';
import { CreateFormDto, SubmitApplicationDto, ReviewApplicationDto, FormType } from './dto/create-form.dto';
import { UpdateFormDto } from './dto/update-form.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';

@ApiTags('forms')
@Controller('forms')
export class FormsController {
  constructor(private readonly formsService: FormsService) {}

  // Rutas para gestión de formularios (solo admin)
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ 
    summary: 'Crear nuevo formulario',
    description: 'Crea un nuevo formulario (solo administradores)'
  })
  @ApiResponse({ status: 201, description: 'Formulario creado exitosamente' })
  @ApiResponse({ status: 401, description: 'No autorizado' })
  @ApiResponse({ status: 403, description: 'Permisos insuficientes' })
  @ApiBody({ type: CreateFormDto })
  async createForm(@Body() createFormDto: CreateFormDto) {
    return await this.formsService.createForm(createFormDto);
  }

  @Get()
  @ApiOperation({ 
    summary: 'Obtener todos los formularios',
    description: 'Retorna una lista de todos los formularios disponibles'
  })
  @ApiResponse({ status: 200, description: 'Lista de formularios obtenida exitosamente' })
  async findAllForms() {
    return await this.formsService.findAllForms();
  }

  @Get(':id')
  async findFormById(@Param('id') id: string) {
    return await this.formsService.findFormById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async updateForm(@Param('id') id: string, @Body() updateFormDto: UpdateFormDto) {
    return await this.formsService.updateForm(id, updateFormDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async deleteForm(@Param('id') id: string) {
    return await this.formsService.deleteForm(id);
  }

  // Rutas para aplicaciones
  @Post('submit')
  @UseGuards(JwtAuthGuard)
  async submitApplication(
    @Req() req: AuthenticatedRequest,
    @Body() submitApplicationDto: SubmitApplicationDto,
  ) {
    const userId = req.user.id;
    return await this.formsService.submitApplication(userId, submitApplicationDto);
  }

  @Get('applications/my')
  @UseGuards(JwtAuthGuard)
  async getMyApplications(@Req() req: AuthenticatedRequest) {
    const userId = req.user.id;
    return await this.formsService.getApplicationsByUser(userId);
  }

  @Get('applications/all')
  @UseGuards(JwtAuthGuard)
  async getAllApplications(@Query('type') type?: FormType) {
    return await this.formsService.getAllApplications(type);
  }

  // Rutas para revisión de aplicaciones (solo staff)
  @Patch('applications/staff/:id/review')
  @UseGuards(JwtAuthGuard)
  async reviewStaffApplication(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
    @Body() reviewData: ReviewApplicationDto,
  ) {
    const reviewerId = req.user.id;
    return await this.formsService.reviewApplication(id, reviewerId, reviewData, FormType.STAFF);
  }

  @Patch('applications/media/:id/review')
  @UseGuards(JwtAuthGuard)
  async reviewMediaApplication(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
    @Body() reviewData: ReviewApplicationDto,
  ) {
    const reviewerId = req.user.id;
    return await this.formsService.reviewApplication(id, reviewerId, reviewData, FormType.MEDIA);
  }

  @Patch('applications/ban-appeal/:id/review')
  @UseGuards(JwtAuthGuard)
  async reviewBanAppeal(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
    @Body() reviewData: ReviewApplicationDto,
  ) {
    const reviewerId = req.user.id;
    return await this.formsService.reviewApplication(id, reviewerId, reviewData, FormType.BAN_APPEAL);
  }

  @Patch('applications/report/:id/review')
  @UseGuards(JwtAuthGuard)
  async reviewReport(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
    @Body() reviewData: ReviewApplicationDto,
  ) {
    const reviewerId = req.user.id;
    return await this.formsService.reviewApplication(id, reviewerId, reviewData, FormType.REPORT);
  }
}
