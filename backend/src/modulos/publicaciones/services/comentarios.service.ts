import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { UsuarioDocument } from '../../usuarios/schemas/usuario.schema.js';
import { CrearComentarioDto } from '../dtos/crear-comentario.dto.js';
import { EditarComentarioDto } from '../dtos/editar-comentario.dto.js';
import { FiltrarComentariosDto } from '../dtos/filtrar-comentarios.dto.js';
import {
  Comentario,
  ComentarioDocument,
} from '../schemas/comentario.schema.js';
import { Publicacion } from '../schemas/publicacion.schema.js';

const CAMPOS_AUTOR = 'nombre apellido nombreUsuario urlImagenPerfil';

@Injectable()
export class ComentariosService {
  constructor(
    @InjectModel(Comentario.name)
    private readonly modeloComentario: Model<Comentario>,
    @InjectModel(Publicacion.name)
    private readonly modeloPublicacion: Model<Publicacion>,
  ) {}

  async crear(
    publicacionId: string,
    datos: CrearComentarioDto,
    usuario: UsuarioDocument,
  ): Promise<ComentarioDocument> {
    const publicacion = await this.modeloPublicacion.findOne({
      _id: publicacionId,
      estaActivo: true,
    });
    if (!publicacion) {
      throw new NotFoundException(
        'La publicación no existe o fue dada de baja.',
      );
    }

    const comentario = await this.modeloComentario.create({
      mensaje: datos.mensaje,
      autor: new Types.ObjectId(usuario.id),
      publicacion: publicacion._id,
    });
    const resultado = await this.modeloPublicacion
      .updateOne(
        { _id: publicacion._id, estaActivo: true },
        { $addToSet: { comentarios: comentario._id } },
      )
      .exec();
    if (resultado.matchedCount === 0) {
      await comentario.deleteOne();
      throw new NotFoundException(
        'La publicación no existe o fue dada de baja.',
      );
    }

    return comentario.populate('autor', CAMPOS_AUTOR);
  }

  async listar(
    publicacionId: string,
    filtros: FiltrarComentariosDto,
  ): Promise<{
    comentarios: ComentarioDocument[];
    total: number;
    offset: number;
    limit: number;
  }> {
    await this.verificarPublicacionActiva(publicacionId);
    const consulta = {
      publicacion: new Types.ObjectId(publicacionId),
      estaActivo: true,
    };
    const [comentarios, total] = await Promise.all([
      this.modeloComentario
        .find(consulta)
        .populate('autor', CAMPOS_AUTOR)
        .sort({ fechaCreacion: -1, _id: -1 })
        .skip(filtros.offset)
        .limit(filtros.limit)
        .exec(),
      this.modeloComentario.countDocuments(consulta).exec(),
    ]);

    return {
      comentarios,
      total,
      offset: filtros.offset,
      limit: filtros.limit,
    };
  }

  async editar(
    publicacionId: string,
    comentarioId: string,
    datos: EditarComentarioDto,
    usuario: UsuarioDocument,
  ): Promise<ComentarioDocument> {
    await this.verificarPublicacionActiva(publicacionId);
    const comentario = await this.modeloComentario.findOne({
      _id: comentarioId,
      publicacion: new Types.ObjectId(publicacionId),
      estaActivo: true,
    });
    if (!comentario) {
      throw new NotFoundException(
        'El comentario no existe o fue dado de baja.',
      );
    }
    if (comentario.autor.toString() !== usuario.id) {
      throw new ForbiddenException(
        'Solo el autor del comentario puede editarlo.',
      );
    }

    comentario.mensaje = datos.mensaje;
    comentario.modificado = true;
    await comentario.save();
    return comentario.populate('autor', CAMPOS_AUTOR);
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
}
