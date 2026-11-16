import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UsuarioDocument } from '../../modulos/usuarios/schemas/usuario.schema.js';

export const UsuarioActual = createParamDecorator(
  (_datos: unknown, contexto: ExecutionContext): UsuarioDocument =>
    contexto.switchToHttp().getRequest<{ user: UsuarioDocument }>().user,
);
