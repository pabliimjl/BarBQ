import { HttpClient, HttpParams } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { URL_API } from '../configuracion/api.config';
import { Comentario, RespuestaComentarios } from '../modelos/comentario.model';
import {
  DatosNuevaPublicacion,
  FiltrosPublicaciones,
  Publicacion,
  RespuestaPublicaciones,
} from '../modelos/publicacion.model';

@Injectable({ providedIn: 'root' })
export class PublicacionesService {
  private readonly http = inject(HttpClient);
  private readonly publicacionesSignal = signal<Publicacion[]>([]);
  private readonly totalSignal = signal(0);

  readonly publicaciones = this.publicacionesSignal.asReadonly();
  readonly total = this.totalSignal.asReadonly();
  readonly hayPublicaciones = computed(() => this.publicacionesSignal().length > 0);

  listarPublicaciones(filtros: FiltrosPublicaciones): Observable<RespuestaPublicaciones> {
    let parametros = new HttpParams()
      .set('ordenarPor', filtros.ordenarPor)
      .set('offset', filtros.offset)
      .set('limit', filtros.limit);
    if (filtros.usuarioId) {
      parametros = parametros.set('usuarioId', filtros.usuarioId);
    }
    if (filtros.incluirComentarios) {
      parametros = parametros
        .set('incluirComentarios', true)
        .set('limiteComentarios', filtros.limiteComentarios ?? 3);
    }

    return this.http
      .get<RespuestaPublicaciones>(`${URL_API}/publicaciones`, {
        params: parametros,
      })
      .pipe(
        tap((respuesta) => {
          this.publicacionesSignal.set(respuesta.publicaciones);
          this.totalSignal.set(respuesta.total);
        }),
      );
  }

  obtenerPublicacion(id: string): Observable<Publicacion> {
    return this.http.get<Publicacion>(`${URL_API}/publicaciones/${id}`);
  }

  listarComentarios(
    publicacionId: string,
    offset: number,
    limit: number,
  ): Observable<RespuestaComentarios> {
    const parametros = new HttpParams().set('offset', offset).set('limit', limit);
    return this.http.get<RespuestaComentarios>(
      `${URL_API}/publicaciones/${publicacionId}/comentarios`,
      { params: parametros },
    );
  }

  crearComentario(publicacionId: string, mensaje: string): Observable<Comentario> {
    return this.http.post<Comentario>(`${URL_API}/publicaciones/${publicacionId}/comentarios`, {
      mensaje,
    });
  }

  editarComentario(
    publicacionId: string,
    comentarioId: string,
    mensaje: string,
  ): Observable<Comentario> {
    return this.http.put<Comentario>(
      `${URL_API}/publicaciones/${publicacionId}/comentarios/${comentarioId}`,
      { mensaje },
    );
  }

  crearPublicacion(datos: DatosNuevaPublicacion): Observable<Publicacion> {
    const formulario = new FormData();
    formulario.append('titulo', datos.titulo);
    formulario.append('descripcion', datos.mensaje);
    if (datos.imagen) {
      formulario.append('imagen', datos.imagen);
    }

    return this.http.post<Publicacion>(`${URL_API}/publicaciones`, formulario).pipe(
      tap((publicacion) => {
        this.publicacionesSignal.update((publicaciones) => [publicacion, ...publicaciones]);
        this.totalSignal.update((total) => total + 1);
      }),
    );
  }

  eliminarPublicacion(id: string): Observable<Publicacion> {
    return this.http
      .delete<Publicacion>(`${URL_API}/publicaciones/${id}`)
      .pipe(tap((publicacion) => this.reemplazarPublicacion(publicacion)));
  }

  darMeGusta(id: string): Observable<Publicacion> {
    return this.http
      .post<Publicacion>(`${URL_API}/publicaciones/${id}/me-gusta`, {})
      .pipe(tap((publicacion) => this.reemplazarPublicacion(publicacion)));
  }

  quitarMeGusta(id: string): Observable<Publicacion> {
    return this.http
      .delete<Publicacion>(`${URL_API}/publicaciones/${id}/me-gusta`)
      .pipe(tap((publicacion) => this.reemplazarPublicacion(publicacion)));
  }

  private reemplazarPublicacion(actualizada: Publicacion): void {
    this.publicacionesSignal.update((publicaciones) =>
      publicaciones.map((publicacion) =>
        publicacion._id === actualizada._id ? actualizada : publicacion,
      ),
    );
  }
}
