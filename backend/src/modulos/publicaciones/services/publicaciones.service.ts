import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AlmacenamientoImagenesService } from '../../../comun/almacenamiento-imagenes/almacenamiento-imagenes.service.js';
import { UsuarioDocument } from '../../usuarios/schemas/usuario.schema.js';
import { CrearPublicacionDto } from '../dtos/crear-publicacion.dto.js';
import { FiltrarPublicacionesDto } from '../dtos/filtrar-publicaciones.dto.js';
import { Comentario } from '../schemas/comentario.schema.js';
import {
  Publicacion,
  PublicacionDocument,
} from '../schemas/publicacion.schema.js';

const CAMPOS_AUTOR = 'nombre apellido nombreUsuario urlImagenPerfil';

@Injectable()
export class PublicacionesService {
  private readonly logger = new Logger(PublicacionesService.name);

  constructor(
    @InjectModel(Publicacion.name)
    private readonly modeloPublicacion: Model<Publicacion>,
    @InjectModel(Comentario.name)
    private readonly modeloComentario: Model<Comentario>,
    private readonly almacenamientoImagenes: AlmacenamientoImagenesService,
  ) {}

  async crear(
    datos: CrearPublicacionDto,
    usuario: UsuarioDocument,
    archivo?: Express.Multer.File,
  ): Promise<PublicacionDocument> {
    const urlImagen = archivo
      ? await this.almacenamientoImagenes.guardarImagen(
          archivo,
          'publicaciones',
        )
      : undefined;

    let publicacion: PublicacionDocument;
    try {
      publicacion = await this.modeloPublicacion.create({
        titulo: datos.titulo,
        descripcion: datos.descripcion,
        urlImagen,
        autor: new Types.ObjectId(usuario.id),
      });
    } catch (error) {
      if (urlImagen) {
        await this.limpiarImagen(urlImagen);
      }
      throw error;
    }
    return publicacion.populate('autor', CAMPOS_AUTOR);
  }

  async listar(filtros: FiltrarPublicacionesDto): Promise<{
    publicaciones: PublicacionDocument[];
    total: number;
    offset: number;
    limit: number;
  }> {
    const consulta = {
      estaActivo: true,
      ...(filtros.usuarioId
        ? { autor: new Types.ObjectId(filtros.usuarioId) }
        : {}),
    };

    const orden: Record<string, -1 | 1> =
      filtros.ordenarPor === 'meGusta'
        ? { cantidadMeGusta: -1 as const, fechaCreacion: -1 as const }
        : { fechaCreacion: -1 as const, _id: -1 as const };

    const consultaPublicaciones = this.modeloPublicacion
      .find(consulta)
      .populate('autor', CAMPOS_AUTOR)
      .sort(orden)
      .skip(filtros.offset)
      .limit(filtros.limit);
    if (filtros.incluirComentarios) {
      consultaPublicaciones.populate({
        path: 'comentarios',
        match: { estaActivo: true },
        options: { sort: { fechaCreacion: -1, _id: -1 } },
        perDocumentLimit: filtros.limiteComentarios,
        populate: { path: 'autor', select: CAMPOS_AUTOR },
      });
    }

    const [publicaciones, total] = await Promise.all([
      consultaPublicaciones.exec(),
      this.modeloPublicacion.countDocuments(consulta).exec(),
    ]);

    return {
      publicaciones,
      total,
      offset: filtros.offset,
      limit: filtros.limit,
    };
  }

  async obtenerPorId(id: string): Promise<PublicacionDocument> {
    const publicacion = await this.modeloPublicacion
      .findOne({ _id: id, estaActivo: true })
      .populate('autor', CAMPOS_AUTOR)
      .exec();
    if (!publicacion) {
      throw new NotFoundException(
        'La publicación no existe o fue dada de baja.',
      );
    }
    return publicacion;
  }

  async darDeBaja(
    id: string,
    usuario: UsuarioDocument,
  ): Promise<PublicacionDocument> {
    const publicacion = await this.modeloPublicacion.findOne({
      _id: id,
      estaActivo: true,
    });
    if (!publicacion) {
      throw new NotFoundException(
        'La publicación no existe o ya fue dada de baja.',
      );
    }
    if (
      publicacion.autor.toString() !== usuario.id &&
      usuario.perfil !== 'administrador'
    ) {
      throw new ForbiddenException(
        'Solo el autor o un administrador puede dar de baja esta publicación.',
      );
    }

    await this.modeloComentario
      .updateMany(
        { publicacion: publicacion._id, estaActivo: true },
        { $set: { estaActivo: false } },
      )
      .exec();
    publicacion.estaActivo = false;
    return publicacion.save();
  }

  async agregarMeGusta(
    id: string,
    usuario: UsuarioDocument,
  ): Promise<PublicacionDocument> {
    const idUsuario = new Types.ObjectId(usuario.id);
    const publicacion = await this.modeloPublicacion
      .findOneAndUpdate(
        {
          _id: id,
          estaActivo: true,
          meGusta: { $ne: idUsuario },
        },
        {
          $addToSet: { meGusta: idUsuario },
          $push: { meGustaConFecha: { usuario: idUsuario, fecha: new Date() } },
          $inc: { cantidadMeGusta: 1 },
        },
        { new: true, runValidators: true },
      )
      .populate('autor', CAMPOS_AUTOR)
      .exec();

    if (publicacion) {
      return publicacion;
    }
    await this.verificarPublicacionActiva(id);
    throw new BadRequestException(
      'Ya habías indicado que te gusta esta publicación.',
    );
  }

  async quitarMeGusta(
    id: string,
    usuario: UsuarioDocument,
  ): Promise<PublicacionDocument> {
    const idUsuario = new Types.ObjectId(usuario.id);
    const publicacion = await this.modeloPublicacion
      .findOneAndUpdate(
        {
          _id: id,
          estaActivo: true,
          meGusta: idUsuario,
        },
        {
          $pull: {
            meGusta: idUsuario,
            meGustaConFecha: { usuario: idUsuario },
          },
          $inc: { cantidadMeGusta: -1 },
        },
        { new: true, runValidators: true },
      )
      .populate('autor', CAMPOS_AUTOR)
      .exec();

    if (publicacion) {
      return publicacion;
    }
    await this.verificarPublicacionActiva(id);
    throw new BadRequestException(
      'No habías indicado que te gusta esta publicación.',
    );
  }

  private async verificarPublicacionActiva(id: string): Promise<void> {
    const existe = await this.modeloPublicacion.exists({
      _id: id,
      estaActivo: true,
    });
    if (!existe) {
      throw new NotFoundException(
        'La publicación no existe o fue dada de baja.',
      );
    }
  }

  private async limpiarImagen(urlImagen: string): Promise<void> {
    try {
      await this.almacenamientoImagenes.eliminarImagen(urlImagen);
    } catch (error: unknown) {
      this.logger.error(
        'No se pudo limpiar una imagen después de fallar la publicación.',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
