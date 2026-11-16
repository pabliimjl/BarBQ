import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseInterceptors,
  ParseFilePipe,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { LoginDto } from '../dtos/login.dto.js';
import { RegistroDto } from '../dtos/registro.dto.js';
import { AutenticacionService } from '../services/autenticacion.service.js';

const tiposImagenPermitidos = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

@Controller('autenticacion')
export class AutenticacionController {
  constructor(private readonly autenticacionService: AutenticacionService) {}

  @Post('registro')
  @UseInterceptors(
    FileInterceptor('imagenPerfil', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_solicitud, archivo, callback) => {
        if (!tiposImagenPermitidos.has(archivo.mimetype)) {
          callback(
            new BadRequestException('La imagen debe ser JPEG, PNG o WebP.'),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  registrar(
    @Body() datos: RegistroDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new FileTypeValidator({
            fileType: /^image\/(jpeg|png|webp)$/,
          }),
        ],
      }),
    )
    archivo: Express.Multer.File,
  ) {
    return this.autenticacionService.registrar(datos, archivo);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  iniciarSesion(@Body() datos: LoginDto) {
    return this.autenticacionService.iniciarSesion(datos);
  }

  @Post('autorizar')
  @HttpCode(HttpStatus.OK)
  autorizar(
    @Headers('authorization') autorizacion?: string,
    @Body('token') tokenCuerpo?: string,
  ) {
    return this.autenticacionService.autorizar(autorizacion, tokenCuerpo);
  }

  @Post('refrescar')
  @HttpCode(HttpStatus.OK)
  refrescar(
    @Headers('authorization') autorizacion?: string,
    @Body('token') tokenCuerpo?: string,
  ) {
    return this.autenticacionService.refrescar(autorizacion, tokenCuerpo);
  }
}
