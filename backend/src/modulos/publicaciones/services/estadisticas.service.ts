import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Usuario } from '../../usuarios/schemas/usuario.schema.js';
import { VisitaPerfil } from '../../usuarios/schemas/visita-perfil.schema.js';
import { Ingreso } from '../../autenticacion/schemas/ingreso.schema.js';
import { Comentario } from '../schemas/comentario.schema.js';
import { Publicacion } from '../schemas/publicacion.schema.js';
import { FiltrarEstadisticasDto } from '../dtos/filtrar-estadisticas.dto.js';

type ConteoPorUsuario = {
  _id: Types.ObjectId;
  cantidadPublicaciones: number;
};

type ConteoIngresos = {
  _id: Types.ObjectId;
  cantidadIngresos: number;
};

type ConteoVisitas = {
  _id: Types.ObjectId;
  cantidadVisitas: number;
};

type ConteoPorFecha = {
  _id: string;
  cantidadComentarios: number;
};

type ConteoPorPublicacion = {
  _id: Types.ObjectId;
  cantidadComentarios: number;
};

type ConteoPorFechaMeGusta = {
  _id: string;
  cantidadMeGusta: number;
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
    @InjectModel(Ingreso.name)
    private readonly modeloIngreso: Model<Ingreso>,
    @InjectModel(VisitaPerfil.name)
    private readonly modeloVisitaPerfil: Model<VisitaPerfil>,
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

  async ingresosPorUsuario(filtros: FiltrarEstadisticasDto) {
    const rango = this.obtenerRangoFechas(filtros);
    const conteos = await this.modeloIngreso
      .aggregate<ConteoIngresos>([
        {
          $match: {
            fechaIngreso: { $gte: rango.desde, $lte: rango.hasta },
          },
        },
        {
          $group: {
            _id: '$usuario',
            cantidadIngresos: { $sum: 1 },
          },
        },
        { $sort: { cantidadIngresos: -1, _id: 1 } },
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
          cantidadIngresos: conteo.cantidadIngresos,
        },
      ];
    });
  }

  async visitasAMiPerfil(filtros: FiltrarEstadisticasDto) {
    const rango = this.obtenerRangoFechas(filtros);
    const consulta: Record<string, unknown> = {
      fechaVisita: { $gte: rango.desde, $lte: rango.hasta },
      $expr: { $ne: ['$visitante', '$perfilVisitado'] },
    };
    if (filtros.usuarioId) {
      consulta['perfilVisitado'] = new Types.ObjectId(filtros.usuarioId);
    }
    const conteos = await this.modeloVisitaPerfil
      .aggregate<ConteoVisitas>([
        { $match: consulta },
        {
          $group: {
            _id: '$perfilVisitado',
            cantidadVisitas: { $sum: 1 },
          },
        },
        { $sort: { cantidadVisitas: -1, _id: 1 } },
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
          cantidadVisitas: conteo.cantidadVisitas,
        },
      ];
    });
  }

  meGustaPorDia(filtros: FiltrarEstadisticasDto) {
    const rango = this.obtenerRangoFechas(filtros);
    return this.modeloPublicacion
      .aggregate<ConteoPorFechaMeGusta>([
        { $unwind: '$meGustaConFecha' },
        {
          $match: {
            'meGustaConFecha.fecha': { $gte: rango.desde, $lte: rango.hasta },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$meGustaConFecha.fecha',
                timezone: 'UTC',
              },
            },
            cantidadMeGusta: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .exec()
      .then((conteos) =>
        conteos.map((conteo) => ({
          fecha: conteo._id,
          cantidadMeGusta: conteo.cantidadMeGusta,
        })),
      );
  }

  private obtenerRangoFechas(filtros: FiltrarEstadisticasDto): {
    desde: Date;
    hasta: Date;
  } {
    const desde = filtros.fechaDesde
      ? new Date(filtros.fechaDesde)
      : new Date(0);
    const hasta = filtros.fechaHasta
      ? new Date(filtros.fechaHasta)
      : new Date();
    if (Number.isNaN(desde.getTime()) || Number.isNaN(hasta.getTime())) {
      throw new BadRequestException(
        'El rango de fechas seleccionado no es válido.',
      );
    }
    if (desde > hasta) {
      throw new BadRequestException(
        'El rango de fechas seleccionado no es válido.',
      );
    }
    if (
      filtros.fechaHasta &&
      /^\d{4}-\d{2}-\d{2}$/.test(filtros.fechaHasta)
    ) {
      hasta.setUTCHours(23, 59, 59, 999);
    }
    return { desde, hasta };
  }
}
