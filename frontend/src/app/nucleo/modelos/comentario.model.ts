export interface AutorComentario {
  _id: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  urlImagenPerfil: string;
}

export interface Comentario {
  _id: string;
  mensaje: string;
  autor: string | AutorComentario;
  publicacion: string;
  fechaCreacion: string;
  fechaActualizacion: string;
  modificado: boolean;
  estaActivo: boolean;
}

export interface RespuestaComentarios {
  comentarios: Comentario[];
  total: number;
  offset: number;
  limit: number;
}
