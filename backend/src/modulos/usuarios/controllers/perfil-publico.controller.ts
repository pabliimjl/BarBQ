import {
  Controller,
  Get,
  Param,
  UseGuards,
} from '@nestjs/common';
import { UsuarioActual } from '../../../comun/decoradores/usuario-actual.decorator.js';
import { JwtAuthGuard } from '../../../comun/guardias/jwt-auth.guard.js';
import { ValidarObjectIdPipe } from '../../../comun/pipes/validar-object-id.pipe.js';
import type { UsuarioDocument } from '../schemas/usuario.schema.js';
import { UsuariosService } from '../services/usuarios.service.js';

@Controller('usuarios')
@UseGuards(JwtAuthGuard)
export class PerfilPublicoController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get(':id')
  obtenerPerfil(
    @Param('id', ValidarObjectIdPipe) id: string,
    @UsuarioActual() visitante: UsuarioDocument,
  ) {
    return this.usuariosService.obtenerPerfilPublico(id, visitante);
  }
}
