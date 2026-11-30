export interface Usuario {
  _id: string;
  nombre: string;
  apellido: string;
  correo: string;
  nombreUsuario: string;
  fechaNacimiento: string;
  descripcionBreve: string;
  urlImagenPerfil: string;
  perfil: 'usuario' | 'administrador';
  estaActivo: boolean;
  fechaCreacion?: string;
}

export interface PerfilPublico {
  id: string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  descripcionBreve: string;
  urlImagenPerfil: string;
  perfil: 'usuario' | 'administrador';
}
