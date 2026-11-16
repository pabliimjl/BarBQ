import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Usuario } from '../../usuarios/schemas/usuario.schema.js';
import { Comentario } from '../schemas/comentario.schema.js';
import { Publicacion } from '../schemas/publicacion.schema.js';
import { FiltrarEstadisticasDto } from '../dtos/filtrar-estadisticas.dto.js';

type ConteoPorUsuario = {
  _id: Types.ObjectId;
  cantidadPublicaciones: number;
};

type ConteoPorFecha = {
  _id: string;
  cantidadComentarios: number;
};

type ConteoPorPublicacion = {
  _id: Types.ObjectId;
  cantidadComentarios: number;
};

@Injectable()
export class EstadisticasService {
  constructor(
    @InjectModel(Publicacion.name)
    private readonly modeloPublicacion: Model<Publicacion>,
    @InjectModel(Comentario.name)
    private readonly modeloComentario: Model<Comentario>,
    @InjectModel(Usuario.name)
    private readonly modeloUsuario: Model<Usuario>,
  ) {}

  async publicacionesPorUsuario(filtros: FiltrarEstadisticasDto) {
    const rango = this.obtenerRangoFechas(filtros);
    const conteos = await this.modeloPublicacion
      .aggregate<ConteoPorUsuario>([
        {
          $match: {
            estaActivo: true,
            fechaCreacion: { $gte: rango.desde, $lte: rango.hasta },
          },
        },
        {
          $group: {
            _id: '$autor',
            cantidadPublicaciones: { $sum: 1 },
          },
        },
        { $sort: { cantidadPublicaciones: -1, _id: 1 } },
      ])
      .exec();
    const usuarios = await this.modeloUsuario
      .find({ _id: { $in: conteos.map((conteo) => conteo._id) } })
      .select('nombre apellido nombreUsuario')
      .exec();
    const usuariosPorId = new Map(
      usuarios.map((usuario) => [usuario.id, usuario]),
    );

    return conteos.flatMap((conteo) => {
      const usuario = usuariosPorId.get(conteo._id.toString());
      if (!usuario) {
        return [];
      }
      return [
        {
          usuarioId: usuario.id,
          nombre: usuario.nombre,
          apellido: usuario.apellido,
          nombreUsuario: usuario.nombreUsuario,
          cantidadPublicaciones: conteo.cantidadPublicaciones,
        },
      ];
    });
  }

  comentariosEnTiempo(filtros: FiltrarEstadisticasDto) {
    const rango = this.obtenerRangoFechas(filtros);
    return this.modeloComentario
      .aggregate<ConteoPorFecha>([
        {
          $match: {
            estaActivo: true,
            fechaCreacion: { $gte: rango.desde, $lte: rango.hasta },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$fechaCreacion',
                timezone: 'UTC',
              },
            },
            cantidadComentarios: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .exec()
      .then((conteos) =>
        conteos.map((conteo) => ({
          fecha: conteo._id,
          cantidadComentarios: conteo.cantidadComentarios,
        })),
      );
  }

  async comentariosPorPublicacion(filtros: FiltrarEstadisticasDto) {
    const rango = this.obtenerRangoFechas(filtros);
    const conteos = await this.modeloComentario
      .aggregate<ConteoPorPublicacion>([
        {
          $match: {
            estaActivo: true,
            fechaCreacion: { $gte: rango.desde, $lte: rango.hasta },
          },
        },
        {
          $group: {
            _id: '$publicacion',
            cantidadComentarios: { $sum: 1 },
          },
        },
        { $sort: { cantidadComentarios: -1, _id: 1 } },
      ])
      .exec();
    const publicaciones = await this.modeloPublicacion
      .find({
        _id: { $in: conteos.map((conteo) => conteo._id) },
        estaActivo: true,
      })
      .select('titulo')
      .exec();
    const publicacionesPorId = new Map(
      publicaciones.map((publicacion) => [publicacion.id, publicacion]),
    );

    return conteos.flatMap((conteo) => {
      const publicacion = publicacionesPorId.get(conteo._id.toString());
      if (!publicacion) {
        return [];
      }
      return [
        {
          publicacionId: publicacion.id,
          titulo: publicacion.titulo,
          cantidadComentarios: conteo.cantidadComentarios,
        },
      ];
    });
  }

  private obtenerRangoFechas(filtros: FiltrarEstadisticasDto): {
    desde: Date;
    hasta: Date;
  } {
    const desde = new Date(filtros.fechaDesde);
    const hasta = new Date(filtros.fechaHasta);
    if (
      Number.isNaN(desde.getTime()) ||
      Number.isNaN(hasta.getTime()) ||
      desde > hasta
    ) {
      throw new BadRequestException(
        'El rango de fechas seleccionado no es válido.',
      );
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(filtros.fechaHasta)) {
      hasta.setUTCHours(23, 59, 59, 999);
    }
    return { desde, hasta };
  }
}
