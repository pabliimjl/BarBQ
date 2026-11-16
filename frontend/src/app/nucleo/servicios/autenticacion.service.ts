import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, Observable, tap } from 'rxjs';
import {
  DatosInicioSesion,
  DatosRegistro,
  RespuestaAutenticacion,
} from '../modelos/autenticacion.model';
import { Usuario } from '../modelos/usuario.model';
import { URL_API } from '../configuracion/api.config';
import { ModalServicio } from './modal-servicio.service';
import { obtenerMensajeHttp } from './mensaje-http.util';
import { SesionTemporizadorService } from './sesion-temporizador.service';

const CLAVE_TOKEN = 'barbq.token';
const CLAVE_USUARIO = 'barbq.usuario';

interface SesionGuardada {
  token: string | null;
  usuario: Usuario | null;
}

function esUsuarioGuardado(valor: unknown): valor is Usuario {
  if (typeof valor !== 'object' || valor === null) {
    return false;
  }
  const usuario = valor as Record<string, unknown>;
  return (
    typeof usuario['_id'] === 'string' &&
    typeof usuario['nombre'] === 'string' &&
    typeof usuario['apellido'] === 'string' &&
    typeof usuario['correo'] === 'string' &&
    typeof usuario['nombreUsuario'] === 'string' &&
    typeof usuario['urlImagenPerfil'] === 'string'
  );
}

function cargarSesionGuardada(): SesionGuardada {
  const token = localStorage.getItem(CLAVE_TOKEN);
  const usuarioGuardado = localStorage.getItem(CLAVE_USUARIO);
  if (!token || !usuarioGuardado) {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
    return { token: null, usuario: null };
  }

  let usuarioDesconocido: unknown = null;
  try {
    usuarioDesconocido = JSON.parse(usuarioGuardado) as unknown;
  } catch (error: unknown) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  }
  if (esUsuarioGuardado(usuarioDesconocido)) {
    return { token, usuario: usuarioDesconocido };
  }

  localStorage.removeItem(CLAVE_TOKEN);
  localStorage.removeItem(CLAVE_USUARIO);
  return { token: null, usuario: null };
}

@Injectable({ providedIn: 'root' })
export class AutenticacionService {
  private readonly http = inject(HttpClient);
  private readonly modal = inject(ModalServicio);
  private readonly temporizador = inject(SesionTemporizadorService);
  private readonly sesionGuardada = cargarSesionGuardada();
  private readonly tokenSignal = signal<string | null>(this.sesionGuardada.token);
  private readonly usuarioSignal = signal<Usuario | null>(this.sesionGuardada.usuario);
  private revisionSesion = 0;

  readonly token = this.tokenSignal.asReadonly();
  readonly usuarioActual = this.usuarioSignal.asReadonly();
  readonly estaAutenticado = computed(() => Boolean(this.tokenSignal()));

  iniciarSesion(datos: DatosInicioSesion): Observable<RespuestaAutenticacion> {
    return this.http
      .post<RespuestaAutenticacion>(`${URL_API}/autenticacion/login`, datos)
      .pipe(tap((respuesta) => this.guardarSesion(respuesta)));
  }

  registrar(datos: DatosRegistro): Observable<RespuestaAutenticacion> {
    const formulario = new FormData();
    formulario.append('nombre', datos.nombre);
    formulario.append('apellido', datos.apellido);
    formulario.append('correo', datos.correo);
    formulario.append('nombreUsuario', datos.nombreUsuario);
    formulario.append('contrasena', datos.contrasena);
    formulario.append('fechaNacimiento', datos.fechaNacimiento);
    formulario.append('descripcionBreve', datos.descripcionBreve);
    formulario.append('imagenPerfil', datos.imagenPerfil);

    return this.http
      .post<RespuestaAutenticacion>(`${URL_API}/autenticacion/registro`, formulario)
      .pipe(tap((respuesta) => this.guardarSesion(respuesta)));
  }

  autorizarSesion(): Observable<Usuario> {
    return this.http.post<Usuario>(`${URL_API}/autenticacion/autorizar`, {}).pipe(
      tap((usuario) => {
        this.usuarioSignal.set(usuario);
        localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
        this.iniciarTemporizador();
      }),
    );
  }

  cerrarSesion(): void {
    this.revisionSesion += 1;
    this.temporizador.detener();
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
    this.tokenSignal.set(null);
    this.usuarioSignal.set(null);
  }

  private guardarSesion(respuesta: RespuestaAutenticacion): void {
    this.revisionSesion += 1;
    localStorage.setItem(CLAVE_TOKEN, respuesta.token);
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(respuesta.usuario));
    this.tokenSignal.set(respuesta.token);
    this.usuarioSignal.set(respuesta.usuario);
    this.iniciarTemporizador();
  }

  private iniciarTemporizador(): void {
    this.temporizador.iniciar(
      () => this.refrescarSesion(),
      () => this.cerrarSesion(),
    );
  }

  private async refrescarSesion(): Promise<boolean> {
    const revision = this.revisionSesion;
    try {
      const respuesta = await firstValueFrom(
        this.http.post<RespuestaAutenticacion>(`${URL_API}/autenticacion/refrescar`, {}),
      );
      if (revision === this.revisionSesion && this.tokenSignal()) {
        this.guardarSesion(respuesta);
        return true;
      }
      return false;
    } catch (error: unknown) {
      if (!(error instanceof HttpErrorResponse && error.status === 401)) {
        this.modal.mostrar(
          obtenerMensajeHttp(error, 'No pudimos extender tu sesión.'),
          'error',
          'No se pudo extender la sesión',
        );
      }
      return false;
    }
  }
}
