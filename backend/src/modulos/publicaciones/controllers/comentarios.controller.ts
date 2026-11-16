import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UsuarioActual } from '../../../comun/decoradores/usuario-actual.decorator.js';
import { JwtAuthGuard } from '../../../comun/guardias/jwt-auth.guard.js';
import { ValidarObjectIdPipe } from '../../../comun/pipes/validar-object-id.pipe.js';
import type { UsuarioDocument } from '../../usuarios/schemas/usuario.schema.js';
import { CrearComentarioDto } from '../dtos/crear-comentario.dto.js';
import { EditarComentarioDto } from '../dtos/editar-comentario.dto.js';
import { FiltrarComentariosDto } from '../dtos/filtrar-comentarios.dto.js';
import { ComentariosService } from '../services/comentarios.service.js';

@Controller('publicaciones/:id/comentarios')
@UseGuards(JwtAuthGuard)
export class ComentariosController {
  constructor(private readonly comentariosService: ComentariosService) {}

  @Post()
  crear(
    @Param('id', ValidarObjectIdPipe) id: string,
    @Body() datos: CrearComentarioDto,
    @UsuarioActual() usuario: UsuarioDocument,
  ) {
    return this.comentariosService.crear(id, datos, usuario);
  }

  @Get()
  listar(
    @Param('id', ValidarObjectIdPipe) id: string,
    @Query() filtros: FiltrarComentariosDto,
  ) {
    return this.comentariosService.listar(id, filtros);
  }

  @Put(':comentarioId')
  @HttpCode(HttpStatus.OK)
  editar(
    @Param('id', ValidarObjectIdPipe) id: string,
    @Param('comentarioId', ValidarObjectIdPipe) comentarioId: string,
    @Body() datos: EditarComentarioDto,
    @UsuarioActual() usuario: UsuarioDocument,
  ) {
    return this.comentariosService.editar(id, comentarioId, datos, usuario);
  }
}
