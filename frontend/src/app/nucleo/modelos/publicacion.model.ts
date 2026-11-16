import { Comentario } from './comentario.model';

export interface AutorPublicacion {
  _id: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  urlImagenPerfil: string;
}

export interface Publicacion {
  _id: string;
  titulo: string;
  descripcion: string;
  urlImagen?: string;
  autor: AutorPublicacion;
  meGusta: string[];
  cantidadMeGusta: number;
  comentarios?: (string | Comentario)[];
  cantidadGuardados: number;
  cantidadCompartidos: number;
  estaActivo: boolean;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface DatosNuevaPublicacion {
  titulo: string;
  mensaje: string;
  imagen?: File;
}

export interface FiltrosPublicaciones {
  ordenarPor: 'fecha' | 'meGusta';
  usuarioId?: string;
  offset: number;
  limit: number;
  incluirComentarios?: boolean;
  limiteComentarios?: number;
}

export interface RespuestaPublicaciones {
  publicaciones: Publicacion[];
  total: number;
  offset: number;
  limit: number;
}
