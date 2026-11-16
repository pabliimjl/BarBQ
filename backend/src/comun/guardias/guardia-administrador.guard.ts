import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { UsuarioDocument } from '../../modulos/usuarios/schemas/usuario.schema.js';

type SolicitudAutenticada = {
  user?: UsuarioDocument;
};

@Injectable()
export class GuardiaAdministrador implements CanActivate {
  canActivate(contexto: ExecutionContext): boolean {
    const solicitud = contexto
      .switchToHttp()
      .getRequest<SolicitudAutenticada>();
    if (solicitud.user?.perfil !== 'administrador') {
      throw new ForbiddenException(
        'Se requiere perfil de administrador para realizar esta acción.',
      );
    }
    return true;
  }
}
