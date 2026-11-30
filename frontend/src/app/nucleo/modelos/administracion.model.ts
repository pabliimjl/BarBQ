import { Usuario } from './usuario.model';

export interface DatosCrearUsuario extends Omit<
  Usuario,
  '_id' | 'estaActivo' | 'fechaCreacion' | 'urlImagenPerfil'
> {
  contrasena: string;
  imagenPerfil: File;
}

export interface ConteoPublicacionesUsuario {
  usuarioId: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  cantidadPublicaciones: number;
}

export interface ConteoComentariosFecha {
  fecha: string;
  cantidadComentarios: number;
}

export interface ConteoComentariosPublicacion {
  publicacionId: string;
  titulo: string;
  cantidadComentarios: number;
}

export interface ConteoIngresosUsuario {
  usuarioId: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  cantidadIngresos: number;
}

export interface ConteoVisitasPerfil {
  usuarioId: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  cantidadVisitas: number;
}

export interface ConteoMeGustaFecha {
  fecha: string;
  cantidadMeGusta: number;
}
