import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AvatarComponent } from '../../../../compartido/ui/atomos/avatar/avatar.component';
import { BotonComponent } from '../../../../compartido/ui/atomos/boton/boton.component';
import { Comentario } from '../../../../nucleo/modelos/comentario.model';
import { Publicacion } from '../../../../nucleo/modelos/publicacion.model';
import { URL_API } from '../../../../nucleo/configuracion/api.config';
import { AutenticacionService } from '../../../../nucleo/servicios/autenticacion.service';
import { ModalServicio } from '../../../../nucleo/servicios/modal-servicio.service';
import { obtenerMensajeHttp } from '../../../../nucleo/servicios/mensaje-http.util';
import { PublicacionesService } from '../../../../nucleo/servicios/publicaciones.service';
import { ImagenRespaldoDirective } from '../../../../compartido/directivas/imagen-respaldo.directive';

const LIMITE_COMENTARIOS = 5;

@Component({
  selector: 'app-detalle-publicacion-pagina',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    AvatarComponent,
    BotonComponent,
    ImagenRespaldoDirective,
  ],
  templateUrl: './detalle-publicacion.pagina.html',
  styleUrl: './detalle-publicacion.pagina.scss',
})
export class DetallePublicacionPagina implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destruir = inject(DestroyRef);
  private readonly formularioConstructor = inject(NonNullableFormBuilder);
  private readonly autenticacion = inject(AutenticacionService);
  private readonly publicacionesService = inject(PublicacionesService);
  private readonly modal = inject(ModalServicio);

  protected readonly usuario = this.autenticacion.usuarioActual;
  protected readonly publicacion = signal<Publicacion | null>(null);
  protected readonly comentarios = signal<Comentario[]>([]);
  protected readonly totalComentarios = signal(0);
  protected readonly idPublicacion = signal('');
  protected readonly cargandoPublicacion = signal(true);
  protected readonly cargandoComentarios = signal(false);
  protected readonly enviandoComentario = signal(false);
  protected readonly comentarioEditando = signal<string | null>(null);
  protected readonly guardandoComentario = signal(false);
  protected readonly eliminandoPublicacion = signal(false);
  protected readonly limiteComentarios = LIMITE_COMENTARIOS;

  protected readonly formularioComentario = this.formularioConstructor.group({
    mensaje: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(2000)]],
  });
  protected readonly formularioEdicion = this.formularioConstructor.group({
    mensaje: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(2000)]],
  });

  ngOnInit(): void {
    this.ruta.paramMap.pipe(takeUntilDestroyed(this.destruir)).subscribe((parametros) => {
      const id = parametros.get('id');
      if (!id) {
        void this.router.navigateByUrl('/publicaciones');
        return;
      }
      this.idPublicacion.set(id);
      this.publicacion.set(null);
      this.comentarios.set([]);
      this.totalComentarios.set(0);
      this.cargandoComentarios.set(false);
      this.cargandoPublicacion.set(true);
      this.formularioComentario.reset();
      this.cancelarEdicion();
      void this.cargarPublicacion(id);
    });
  }

  protected async cargarMasComentarios(): Promise<void> {
    await this.cargarComentarios(this.idPublicacion(), true);
  }

  protected puedeEliminarPublicacion(publicacion: Publicacion): boolean {
    const usuario = this.usuario();
    return Boolean(
      usuario && (publicacion.autor._id === usuario._id || usuario.perfil === 'administrador'),
    );
  }

  protected async eliminarPublicacion(publicacion: Publicacion): Promise<void> {
    if (this.eliminandoPublicacion()) {
      return;
    }
    const confirmado = await this.modal.confirmar(
      'La publicación y sus comentarios dejarán de estar disponibles en la comunidad.',
      '¿Dar de baja esta publicación?',
      'Dar de baja',
    );
    if (!confirmado) {
      return;
    }

    this.eliminandoPublicacion.set(true);
    try {
      await firstValueFrom(this.publicacionesService.eliminarPublicacion(publicacion._id));
      this.modal.mostrar('La publicación fue dada de baja.', 'exito', 'Acción completada');
      await this.router.navigateByUrl('/publicaciones');
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos dar de baja la publicación.'),
        'error',
        'No se pudo completar la acción',
      );
    } finally {
      this.eliminandoPublicacion.set(false);
    }
  }

  protected async enviarComentario(): Promise<void> {
    this.formularioComentario.markAllAsTouched();
    if (this.formularioComentario.invalid || this.enviandoComentario()) {
      return;
    }

    const publicacionId = this.idPublicacion();
    const mensaje = this.formularioComentario.controls.mensaje.value.trim();
    this.enviandoComentario.set(true);
    try {
      const comentario = await firstValueFrom(
        this.publicacionesService.crearComentario(publicacionId, mensaje),
      );
      if (publicacionId === this.idPublicacion()) {
        this.comentarios.update((actuales) => [
          comentario,
          ...actuales.filter((actual) => actual._id !== comentario._id),
        ]);
        this.totalComentarios.update((total) => total + 1);
        this.formularioComentario.reset();
      }
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos enviar tu comentario.'),
        'error',
        'No se pudo comentar',
      );
    } finally {
      this.enviandoComentario.set(false);
    }
  }

  protected iniciarEdicion(comentario: Comentario): void {
    this.formularioEdicion.controls.mensaje.setValue(comentario.mensaje);
    this.comentarioEditando.set(comentario._id);
  }

  protected cancelarEdicion(): void {
    this.comentarioEditando.set(null);
    this.formularioEdicion.reset();
  }

  protected async guardarEdicion(comentario: Comentario): Promise<void> {
    this.formularioEdicion.markAllAsTouched();
    if (this.formularioEdicion.invalid || this.guardandoComentario()) {
      return;
    }

    const publicacionId = this.idPublicacion();
    const mensaje = this.formularioEdicion.controls.mensaje.value.trim();
    this.guardandoComentario.set(true);
    try {
      const actualizado = await firstValueFrom(
        this.publicacionesService.editarComentario(publicacionId, comentario._id, mensaje),
      );
      if (publicacionId === this.idPublicacion()) {
        this.comentarios.update((actuales) =>
          actuales.map((actual) => (actual._id === actualizado._id ? actualizado : actual)),
        );
        this.cancelarEdicion();
      }
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos guardar los cambios del comentario.'),
        'error',
        'No se pudo editar',
      );
    } finally {
      this.guardandoComentario.set(false);
    }
  }

  protected nombreAutor(comentario: Comentario): string {
    return typeof comentario.autor === 'string'
      ? 'Bioquímico'
      : `${comentario.autor.nombre} ${comentario.autor.apellido}`;
  }

  protected nombreUsuarioAutor(comentario: Comentario): string | null {
    return typeof comentario.autor === 'string' ? null : comentario.autor.nombreUsuario;
  }

  protected rutaPerfilAutor(comentario: Comentario): string | string[] | null {
    const autorId =
      typeof comentario.autor === 'string' ? comentario.autor : comentario.autor._id;
    if (!autorId) {
      return null;
    }
    return autorId === this.usuario()?._id ? '/mi-perfil' : ['/perfil', autorId];
  }

  protected urlImagenAutor(comentario: Comentario): string | null {
    if (typeof comentario.autor === 'string' || !comentario.autor.urlImagenPerfil) {
      return null;
    }
    return new URL(comentario.autor.urlImagenPerfil, URL_API).toString();
  }

  protected urlImagenPublicacion(url: string): string {
    return new URL(url, URL_API).toString();
  }

  protected esAutor(comentario: Comentario): boolean {
    const autorId = typeof comentario.autor === 'string' ? comentario.autor : comentario.autor._id;
    return autorId === this.usuario()?._id;
  }

  protected rutaPerfilAutorPublicacion(): string | string[] {
    const autorId = this.publicacion()?.autor._id;
    return autorId && autorId === this.usuario()?._id
      ? '/mi-perfil'
      : ['/perfil', autorId ?? ''];
  }

  protected mensajeErrorComentario(): string | null {
    const control = this.formularioComentario.controls.mensaje;
    if (!control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required') || control.hasError('pattern')) {
      return 'Escribe un comentario antes de enviarlo.';
    }
    return 'El comentario no puede superar 2000 caracteres.';
  }

  protected mensajeErrorEdicion(): string | null {
    const control = this.formularioEdicion.controls.mensaje;
    if (!control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required') || control.hasError('pattern')) {
      return 'El comentario no puede quedar vacío.';
    }
    return 'El comentario no puede superar 2000 caracteres.';
  }

  private async cargarPublicacion(id: string): Promise<void> {
    this.cargandoPublicacion.set(true);
    try {
      const publicacion = await firstValueFrom(this.publicacionesService.obtenerPublicacion(id));
      if (id !== this.idPublicacion()) {
        return;
      }
      this.publicacion.set(publicacion);
      await this.cargarComentarios(id, false);
    } catch (error: unknown) {
      if (id === this.idPublicacion()) {
        this.modal.mostrar(
          obtenerMensajeHttp(error, 'No pudimos cargar esta publicación.'),
          'error',
          'Publicación no disponible',
        );
        await this.router.navigateByUrl('/publicaciones');
      }
    } finally {
      if (id === this.idPublicacion()) {
        this.cargandoPublicacion.set(false);
      }
    }
  }

  private async cargarComentarios(publicacionId: string, anexar: boolean): Promise<void> {
    if (!publicacionId || this.cargandoComentarios()) {
      return;
    }
    const offset = anexar ? this.comentarios().length : 0;
    const comentariosPrevios = this.comentarios();
    this.cargandoComentarios.set(true);
    try {
      const respuesta = await firstValueFrom(
        this.publicacionesService.listarComentarios(publicacionId, offset, this.limiteComentarios),
      );
      if (publicacionId !== this.idPublicacion()) {
        return;
      }
      this.comentarios.set(
        anexar
          ? [
              ...comentariosPrevios,
              ...respuesta.comentarios.filter(
                (comentario) => !comentariosPrevios.some((previo) => previo._id === comentario._id),
              ),
            ]
          : respuesta.comentarios,
      );
      this.totalComentarios.set(respuesta.total);
    } catch (error: unknown) {
      if (publicacionId === this.idPublicacion()) {
        this.modal.mostrar(
          obtenerMensajeHttp(error, 'No pudimos cargar los comentarios.'),
          'error',
          'Error al cargar comentarios',
        );
      }
    } finally {
      if (publicacionId === this.idPublicacion()) {
        this.cargandoComentarios.set(false);
      }
    }
  }
}
