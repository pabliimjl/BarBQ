import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { MongoServerError } from 'mongodb';
import { hash } from 'bcrypt';
import { Model, Types } from 'mongoose';
import { AlmacenamientoImagenesService } from '../../../comun/almacenamiento-imagenes/almacenamiento-imagenes.service.js';
import { CrearUsuarioDto } from '../dtos/crear-usuario.dto.js';
import { Usuario, UsuarioDocument } from '../schemas/usuario.schema.js';
import { VisitaPerfil } from '../schemas/visita-perfil.schema.js';

@Injectable()
export class UsuariosService {
  private readonly logger = new Logger(UsuariosService.name);

  constructor(
    @InjectModel(Usuario.name)
    private readonly modeloUsuario: Model<Usuario>,
    @InjectModel(VisitaPerfil.name)
    private readonly modeloVisitaPerfil: Model<VisitaPerfil>,
    private readonly almacenamientoImagenes: AlmacenamientoImagenesService,
  ) {}

  buscarParaRegistro(
    correo: string,
    nombreUsuario: string,
  ): Promise<UsuarioDocument | null> {
    return this.modeloUsuario
      .findOne({
        $or: [{ correo: correo.toLowerCase() }, { nombreUsuario }],
      })
      .exec() as Promise<UsuarioDocument | null>;
  }

  buscarParaAutenticacion(
    correo: string,
    nombreUsuario: string,
  ): Promise<UsuarioDocument | null> {
    return this.modeloUsuario
      .findOne({
        $or: [{ correo: correo.toLowerCase() }, { nombreUsuario }],
      })
      .select('+contrasena')
      .exec() as Promise<UsuarioDocument | null>;
  }

  buscarPorId(id: string): Promise<UsuarioDocument | null> {
    return this.modeloUsuario
      .findById(id)
      .exec() as Promise<UsuarioDocument | null>;
  }

  async obtenerPerfilPublico(
    id: string,
    visitante: UsuarioDocument,
  ): Promise<{
    id: string;
    nombre: string;
    apellido: string;
    nombreUsuario: string;
    descripcionBreve: string;
    urlImagenPerfil: string;
    perfil: Usuario['perfil'];
  }> {
    const usuario = await this.modeloUsuario
      .findOne({ _id: id, estaActivo: true })
      .select(
        'nombre apellido nombreUsuario descripcionBreve urlImagenPerfil perfil',
      )
      .exec();
    if (!usuario) {
      throw new NotFoundException('El usuario no existe o está deshabilitado.');
    }

    if (usuario.id !== visitante.id) {
      await this.modeloVisitaPerfil.create({
        perfilVisitado: usuario._id,
        visitante: new Types.ObjectId(visitante.id),
      });
    }
    return {
      id: usuario.id,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      nombreUsuario: usuario.nombreUsuario,
      descripcionBreve: usuario.descripcionBreve,
      urlImagenPerfil: usuario.urlImagenPerfil,
      perfil: usuario.perfil,
    };
  }

  crear(datos: Partial<Usuario>): Promise<UsuarioDocument> {
    return this.modeloUsuario.create(datos);
  }

  listar(): Promise<UsuarioDocument[]> {
    return this.modeloUsuario
      .find()
      .select('-contrasena')
      .sort({ fechaCreacion: -1 })
      .exec() as Promise<UsuarioDocument[]>;
  }

  async crearComoAdministrador(
    datos: CrearUsuarioDto,
    archivo: Express.Multer.File,
  ): Promise<Record<string, unknown>> {
    const correo = datos.correo.toLowerCase();
    const existente = await this.buscarParaRegistro(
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

    try {
      const usuario = await this.modeloUsuario.create({
        nombre: datos.nombre,
        apellido: datos.apellido,
        correo,
        nombreUsuario: datos.nombreUsuario,
        contrasena: await hash(datos.contrasena, 12),
        fechaNacimiento: datos.fechaNacimiento,
        descripcionBreve: datos.descripcionBreve,
        urlImagenPerfil,
        perfil: datos.perfil,
        estaActivo: true,
      });
      return this.usuarioSeguro(usuario);
    } catch (error: unknown) {
      await this.limpiarImagen(urlImagenPerfil);
      if (error instanceof MongoServerError && error.code === 11000) {
        throw new BadRequestException(
          'El correo o nombre de usuario ya está registrado.',
        );
      }
      throw error;
    }
  }

  async cambiarEstado(
    id: string,
    estaActivo: boolean,
  ): Promise<Record<string, unknown>> {
    const usuario = await this.modeloUsuario
      .findByIdAndUpdate(id, { estaActivo }, { new: true, runValidators: true })
      .select('-contrasena')
      .exec();
    if (!usuario) {
      throw new NotFoundException('El usuario no existe.');
    }
    return this.usuarioSeguro(usuario);
  }

  private usuarioSeguro(usuario: UsuarioDocument): Record<string, unknown> {
    const objetoUsuario = usuario.toObject();
    const { contrasena: _contrasena, ...usuarioSinContrasena } = objetoUsuario;
    return usuarioSinContrasena;
  }

  private async limpiarImagen(urlImagen: string): Promise<void> {
    try {
      await this.almacenamientoImagenes.eliminarImagen(urlImagen);
    } catch (error: unknown) {
      this.logger.error(
        'No se pudo limpiar una imagen después de fallar el alta del usuario.',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
