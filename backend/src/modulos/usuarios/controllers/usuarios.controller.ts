import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  FileTypeValidator,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { GuardiaAdministrador } from '../../../comun/guardias/guardia-administrador.guard.js';
import { JwtAuthGuard } from '../../../comun/guardias/jwt-auth.guard.js';
import { ValidarObjectIdPipe } from '../../../comun/pipes/validar-object-id.pipe.js';
import { CrearUsuarioDto } from '../dtos/crear-usuario.dto.js';
import { UsuariosService } from '../services/usuarios.service.js';

const TIPOS_IMAGEN_PERMITIDOS = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const TAMANO_MAXIMO_IMAGEN = 5 * 1024 * 1024;

@Controller('usuarios')
@UseGuards(JwtAuthGuard, GuardiaAdministrador)
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get()
  listar() {
    return this.usuariosService.listar();
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('imagenPerfil', {
      storage: memoryStorage(),
      limits: { fileSize: TAMANO_MAXIMO_IMAGEN },
      fileFilter: (_solicitud, archivo, callback) => {
        if (!TIPOS_IMAGEN_PERMITIDOS.has(archivo.mimetype)) {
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
  crear(
    @Body() datos: CrearUsuarioDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: TAMANO_MAXIMO_IMAGEN }),
          new FileTypeValidator({
            fileType: /^image\/(jpeg|png|webp)$/,
          }),
        ],
      }),
    )
    archivo: Express.Multer.File,
  ) {
    return this.usuariosService.crearComoAdministrador(datos, archivo);
  }

  @Delete(':id')
  deshabilitar(@Param('id', ValidarObjectIdPipe) id: string) {
    return this.usuariosService.cambiarEstado(id, false);
  }

  @Post(':id/habilitar')
  habilitar(@Param('id', ValidarObjectIdPipe) id: string) {
    return this.usuariosService.cambiarEstado(id, true);
  }
}
