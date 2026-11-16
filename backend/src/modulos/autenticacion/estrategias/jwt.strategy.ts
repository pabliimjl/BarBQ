import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Types } from 'mongoose';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsuarioDocument } from '../../usuarios/schemas/usuario.schema.js';
import { UsuariosService } from '../../usuarios/services/usuarios.service.js';

type DatosToken = {
  id?: string;
  sub?: string;
  correo: string;
  nombreUsuario: string;
  perfil: 'usuario' | 'administrador';
  exp?: number;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configuracion: ConfigService,
    private readonly usuariosService: UsuariosService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configuracion.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(carga: DatosToken): Promise<UsuarioDocument> {
    const id = carga.id ?? carga.sub;
    if (
      !id ||
      !Types.ObjectId.isValid(id) ||
      typeof carga.exp !== 'number' ||
      carga.exp <= Math.floor(Date.now() / 1000)
    ) {
      throw new UnauthorizedException('El token es inválido o ha vencido.');
    }

    const usuario = await this.usuariosService.buscarPorId(id);
    if (!usuario) {
      throw new UnauthorizedException(
        'El usuario asociado al token no existe.',
      );
    }
    if (!usuario.estaActivo) {
      throw new UnauthorizedException(
        'Tu cuenta ha sido deshabilitada por un administrador.',
      );
    }
    return usuario;
  }
}
