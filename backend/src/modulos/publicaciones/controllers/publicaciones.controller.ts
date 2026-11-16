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
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { UsuarioActual } from '../../../comun/decoradores/usuario-actual.decorator.js';
import { JwtAuthGuard } from '../../../comun/guardias/jwt-auth.guard.js';
import { ValidarObjectIdPipe } from '../../../comun/pipes/validar-object-id.pipe.js';
import type { UsuarioDocument } from '../../usuarios/schemas/usuario.schema.js';
import { CrearPublicacionDto } from '../dtos/crear-publicacion.dto.js';
import { FiltrarPublicacionesDto } from '../dtos/filtrar-publicaciones.dto.js';
import { PublicacionesService } from '../services/publicaciones.service.js';

const TIPOS_IMAGEN_PERMITIDOS = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const TAMANO_MAXIMO_IMAGEN = 5 * 1024 * 1024;

@Controller('publicaciones')
@UseGuards(JwtAuthGuard)
export class PublicacionesController {
  constructor(private readonly publicacionesService: PublicacionesService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('imagen', {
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
    @Body() datos: CrearPublicacionDto,
    @UsuarioActual() usuario: UsuarioDocument,
    @UploadedFile(
      new ParseFilePipe({
        fileIsRequired: false,
        validators: [
          new MaxFileSizeValidator({ maxSize: TAMANO_MAXIMO_IMAGEN }),
          new FileTypeValidator({
            fileType: /^image\/(jpeg|png|webp)$/,
          }),
        ],
      }),
    )
    archivo?: Express.Multer.File,
  ) {
    return this.publicacionesService.crear(datos, usuario, archivo);
  }

  @Get()
  listar(@Query() filtros: FiltrarPublicacionesDto) {
    return this.publicacionesService.listar(filtros);
  }

  @Get(':id')
  obtenerPorId(@Param('id', ValidarObjectIdPipe) id: string) {
    return this.publicacionesService.obtenerPorId(id);
  }

  @Delete(':id')
  darDeBaja(
    @Param('id', ValidarObjectIdPipe) id: string,
    @UsuarioActual() usuario: UsuarioDocument,
  ) {
    return this.publicacionesService.darDeBaja(id, usuario);
  }

  @Post(':id/me-gusta')
  agregarMeGusta(
    @Param('id', ValidarObjectIdPipe) id: string,
    @UsuarioActual() usuario: UsuarioDocument,
  ) {
    return this.publicacionesService.agregarMeGusta(id, usuario);
  }

  @Delete(':id/me-gusta')
  quitarMeGusta(
    @Param('id', ValidarObjectIdPipe) id: string,
    @UsuarioActual() usuario: UsuarioDocument,
  ) {
    return this.publicacionesService.quitarMeGusta(id, usuario);
  }
}
