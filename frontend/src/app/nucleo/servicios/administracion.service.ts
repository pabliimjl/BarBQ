import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ConteoComentariosFecha,
  ConteoComentariosPublicacion,
  ConteoIngresosUsuario,
  ConteoMeGustaFecha,
  ConteoPublicacionesUsuario,
  ConteoVisitasPerfil,
  DatosCrearUsuario,
} from '../modelos/administracion.model';
import { Usuario } from '../modelos/usuario.model';
import { URL_API } from '../configuracion/api.config';

@Injectable({ providedIn: 'root' })
export class AdministracionService {
  private readonly http = inject(HttpClient);

  listarUsuarios(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(`${URL_API}/usuarios`);
  }

  crearUsuario(datos: DatosCrearUsuario): Observable<Usuario> {
    const formulario = new FormData();
    formulario.append('nombre', datos.nombre);
    formulario.append('apellido', datos.apellido);
    formulario.append('correo', datos.correo);
    formulario.append('nombreUsuario', datos.nombreUsuario);
    formulario.append('contrasena', datos.contrasena);
    formulario.append('fechaNacimiento', datos.fechaNacimiento);
    formulario.append('descripcionBreve', datos.descripcionBreve);
    formulario.append('perfil', datos.perfil);
    formulario.append('imagenPerfil', datos.imagenPerfil);

    return this.http.post<Usuario>(`${URL_API}/usuarios`, formulario);
  }

  deshabilitarUsuario(id: string): Observable<Usuario> {
    return this.http.delete<Usuario>(`${URL_API}/usuarios/${id}`);
  }

  habilitarUsuario(id: string): Observable<Usuario> {
    return this.http.post<Usuario>(`${URL_API}/usuarios/${id}/habilitar`, {});
  }

  obtenerPublicacionesPorUsuario(
    fechaDesde: string,
    fechaHasta: string,
  ): Observable<ConteoPublicacionesUsuario[]> {
    return this.http.get<ConteoPublicacionesUsuario[]>(
      `${URL_API}/publicaciones/estadisticas/publicaciones-por-usuario`,
      { params: this.parametrosFecha(fechaDesde, fechaHasta) },
    );
  }

  obtenerComentariosEnTiempo(
    fechaDesde: string,
    fechaHasta: string,
  ): Observable<ConteoComentariosFecha[]> {
    return this.http.get<ConteoComentariosFecha[]>(
      `${URL_API}/publicaciones/estadisticas/comentarios-en-tiempo`,
      { params: this.parametrosFecha(fechaDesde, fechaHasta) },
    );
  }

  obtenerComentariosPorPublicacion(
    fechaDesde: string,
    fechaHasta: string,
  ): Observable<ConteoComentariosPublicacion[]> {
    return this.http.get<ConteoComentariosPublicacion[]>(
      `${URL_API}/publicaciones/estadisticas/comentarios-por-publicacion`,
      { params: this.parametrosFecha(fechaDesde, fechaHasta) },
    );
  }

  obtenerIngresosPorUsuario(
    fechaDesde: string,
    fechaHasta: string,
  ): Observable<ConteoIngresosUsuario[]> {
    return this.http.get<ConteoIngresosUsuario[]>(
      `${URL_API}/publicaciones/estadisticas/ingresos-por-usuario`,
      { params: this.parametrosFecha(fechaDesde, fechaHasta) },
    );
  }

  obtenerVisitasAmiPerfil(
    fechaDesde: string,
    fechaHasta: string,
  ): Observable<ConteoVisitasPerfil[]> {
    return this.http.get<ConteoVisitasPerfil[]>(
      `${URL_API}/publicaciones/estadisticas/visitas-a-mi-perfil`,
      { params: this.parametrosFecha(fechaDesde, fechaHasta) },
    );
  }

  obtenerMeGustaPorDia(
    fechaDesde: string,
    fechaHasta: string,
  ): Observable<ConteoMeGustaFecha[]> {
    return this.http.get<ConteoMeGustaFecha[]>(
      `${URL_API}/publicaciones/estadisticas/me-gusta-por-dia`,
      { params: this.parametrosFecha(fechaDesde, fechaHasta) },
    );
  }

  private parametrosFecha(fechaDesde: string, fechaHasta: string): HttpParams {
    return new HttpParams().set('fechaDesde', fechaDesde).set('fechaHasta', fechaHasta);
  }
}
