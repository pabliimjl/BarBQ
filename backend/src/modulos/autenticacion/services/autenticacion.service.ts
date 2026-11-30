import {
  BadRequestException,
  Logger,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcrypt';
import { MongoServerError } from 'mongodb';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AlmacenamientoImagenesService } from '../../../comun/almacenamiento-imagenes/almacenamiento-imagenes.service.js';
import {
  Usuario,
  UsuarioDocument,
} from '../../usuarios/schemas/usuario.schema.js';
import { UsuariosService } from '../../usuarios/services/usuarios.service.js';
import { LoginDto } from '../dtos/login.dto.js';
import { RegistroDto } from '../dtos/registro.dto.js';
import { Ingreso } from '../schemas/ingreso.schema.js';

type DatosToken = {
  id?: string;
  sub?: string;
  correo: string;
  nombreUsuario: string;
  perfil: Usuario['perfil'];
  exp?: number;
};

@Injectable()
export class AutenticacionService {
  private readonly logger = new Logger(AutenticacionService.name);

  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly jwtService: JwtService,
    private readonly configuracion: ConfigService,
    private readonly almacenamientoImagenes: AlmacenamientoImagenesService,
    @InjectModel(Ingreso.name)
    private readonly modeloIngreso: Model<Ingreso>,
  ) {}

  async registrar(
    datos: RegistroDto,
    archivo: Express.Multer.File,
  ): Promise<{ usuario: Record<string, unknown>; token: string }> {
    const correo = datos.correo.toLowerCase();
    const existente = await this.usuariosService.buscarParaRegistro(
      correo,
      datos.nombreUsuario,
    );
    if (existente) {
      throw new BadRequestException(
        'El correo o nombre de usuario ya está registrado.',
      );
    }

    const urlImagenPerfil = await this.almacenamientoImagenes.guardarImagen(
      archivo,
      'perfiles',
    );

    let usuario: UsuarioDocument;
    try {
      const contrasena = await hash(datos.contrasena, 12);
      usuario = await this.usuariosService.crear({
        nombre: datos.nombre,
        apellido: datos.apellido,
        correo,
        nombreUsuario: datos.nombreUsuario,
        contrasena,
        fechaNacimiento: datos.fechaNacimiento,
        descripcionBreve: datos.descripcionBreve,
        urlImagenPerfil,
      });
    } catch (error: unknown) {
      await this.limpiarImagen(urlImagenPerfil);
      if (error instanceof MongoServerError && error.code === 11000) {
        throw new BadRequestException(
          'El correo o nombre de usuario ya está registrado.',
        );
      }
      throw error;
    }
    return this.crearRespuesta(usuario);
  }

  async iniciarSesion(
    datos: LoginDto,
  ): Promise<{ usuario: Record<string, unknown>; token: string }> {
    if (!datos.correo && !datos.nombreUsuario) {
      throw new BadRequestException(
        'Debes ingresar un correo o nombre de usuario.',
      );
    }

    const usuario = await this.usuariosService.buscarParaAutenticacion(
      datos.correo ?? '',
      datos.nombreUsuario ?? '',
    );

    if (!usuario || !(await compare(datos.contrasena, usuario.contrasena))) {
      throw new UnauthorizedException('Credenciales incorrectas.');
    }
    if (!usuario.estaActivo) {
      throw new UnauthorizedException(
        'Tu cuenta ha sido deshabilitada por un administrador.',
      );
    }
    await this.modeloIngreso.create({ usuario: usuario._id });
    return this.crearRespuesta(usuario);
  }

  async autorizar(
    autorizacion?: string,
    tokenCuerpo?: string,
  ): Promise<Record<string, unknown>> {
    const carga = await this.verificarToken(
      this.extraerToken(autorizacion, tokenCuerpo),
    );
    const usuario = await this.buscarUsuarioActivo(carga);
    return this.usuarioSeguro(usuario);
  }

  async refrescar(
    autorizacion?: string,
    tokenCuerpo?: string,
  ): Promise<{ usuario: Record<string, unknown>; token: string }> {
    const carga = await this.verificarToken(
      this.extraerToken(autorizacion, tokenCuerpo),
    );
    const usuario = await this.buscarUsuarioActivo(carga);
    return this.crearRespuesta(usuario);
  }

  private async crearRespuesta(
    usuario: UsuarioDocument,
  ): Promise<{ usuario: Record<string, unknown>; token: string }> {
    const datosToken: DatosToken = {
      id: usuario.id,
      correo: usuario.correo,
      nombreUsuario: usuario.nombreUsuario,
      perfil: usuario.perfil,
    };
    const token = await this.jwtService.signAsync(datosToken, {
      secret: this.configuracion.getOrThrow<string>('JWT_SECRET'),
      expiresIn: '15m',
    });
    return { usuario: this.usuarioSeguro(usuario), token };
  }

  private usuarioSeguro(usuario: UsuarioDocument): Record<string, unknown> {
    const objetoUsuario = usuario.toObject();
    const { contrasena: _contrasena, ...usuarioSeguro } = objetoUsuario;
    return usuarioSeguro;
  }

  private async limpiarImagen(urlImagen: string): Promise<void> {
    try {
      await this.almacenamientoImagenes.eliminarImagen(urlImagen);
    } catch (error: unknown) {
      this.logger.error(
        'No se pudo limpiar una imagen después de fallar el registro.',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  private extraerToken(autorizacion?: string, tokenCuerpo?: string): string {
    if (autorizacion !== undefined) {
      const coincidencia = /^Bearer\s+(\S+)$/i.exec(autorizacion.trim());
      if (!coincidencia) {
        throw new UnauthorizedException(
          'El token de autenticación no es válido.',
        );
      }
      return coincidencia[1];
    }
    if (typeof tokenCuerpo === 'string' && tokenCuerpo.trim()) {
      return tokenCuerpo.trim();
    }
    throw new UnauthorizedException(
      'Debes proporcionar un token de autenticación.',
    );
  }

  private async verificarToken(token: string): Promise<DatosToken> {
    let carga: unknown;
    try {
      carga = await this.jwtService.verifyAsync<Record<string, unknown>>(
        token,
        {
          secret: this.configuracion.getOrThrow<string>('JWT_SECRET'),
          ignoreExpiration: false,
        },
      );
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(
          error.name,
        )
      ) {
        throw new UnauthorizedException('El token es inválido o ha vencido.');
      }
      throw error;
    }
    if (!this.esDatosToken(carga)) {
      throw new UnauthorizedException('El contenido del token no es válido.');
    }
    return carga;
  }

  private esDatosToken(carga: unknown): carga is DatosToken {
    if (typeof carga !== 'object' || carga === null) {
      return false;
    }
    const datos = carga as Record<string, unknown>;
    const id = typeof datos['id'] === 'string' ? datos['id'] : datos['sub'];
    return (
      typeof id === 'string' &&
      Types.ObjectId.isValid(id) &&
      typeof datos['correo'] === 'string' &&
      typeof datos['nombreUsuario'] === 'string' &&
      typeof datos['exp'] === 'number' &&
      Number.isFinite(datos['exp']) &&
      (datos['perfil'] === 'usuario' || datos['perfil'] === 'administrador')
    );
  }

  private async buscarUsuarioActivo(
    carga: DatosToken,
  ): Promise<UsuarioDocument> {
    const id = carga.id ?? carga.sub;
    if (!id) {
      throw new UnauthorizedException(
        'El token no contiene un usuario válido.',
      );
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
