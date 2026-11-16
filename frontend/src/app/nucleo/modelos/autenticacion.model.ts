import { Usuario } from './usuario.model';

export interface RespuestaAutenticacion {
  usuario: Usuario;
  token: string;
}

export interface DatosInicioSesion {
  correo?: string;
  nombreUsuario?: string;
  contrasena: string;
}

export interface DatosRegistro {
  nombre: string;
  apellido: string;
  correo: string;
  nombreUsuario: string;
  contrasena: string;
  fechaNacimiento: string;
  descripcionBreve: string;
  imagenPerfil: File;
}
