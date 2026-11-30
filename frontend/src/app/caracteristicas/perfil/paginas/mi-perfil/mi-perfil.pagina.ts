import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { RouterLink } from '@angular/router';
import { AvatarComponent } from '../../../../compartido/ui/atomos/avatar/avatar.component';
import { TarjetaPublicacionComponent } from '../../../../compartido/ui/organismos/tarjeta-publicacion/tarjeta-publicacion.component';
import { Publicacion } from '../../../../nucleo/modelos/publicacion.model';
import { Comentario } from '../../../../nucleo/modelos/comentario.model';
import { AutenticacionService } from '../../../../nucleo/servicios/autenticacion.service';
import { ModalServicio } from '../../../../nucleo/servicios/modal-servicio.service';
import { obtenerMensajeHttp } from '../../../../nucleo/servicios/mensaje-http.util';
import { PublicacionesService } from '../../../../nucleo/servicios/publicaciones.service';
import { URL_API } from '../../../../nucleo/configuracion/api.config';

@Component({
  selector: 'app-mi-perfil-pagina',
  standalone: true,
  imports: [AvatarComponent, DatePipe, RouterLink, TarjetaPublicacionComponent],
  templateUrl: './mi-perfil.pagina.html',
  styleUrl: './mi-perfil.pagina.scss',
})
export class MiPerfilPagina implements OnInit {
  protected readonly autenticacion = inject(AutenticacionService);
  private readonly publicacionesService = inject(PublicacionesService);
  private readonly modal = inject(ModalServicio);

  protected readonly publicaciones = signal<Publicacion[]>([]);
  protected readonly cargandoPublicaciones = signal(false);
  protected readonly publicacionEnProceso = signal<string | null>(null);
  protected readonly urlImagen = computed(() => {
    const url = this.autenticacion.usuarioActual()?.urlImagenPerfil;
    return url ? new URL(url, URL_API).toString() : null;
  });

  ngOnInit(): void {
    const usuario = this.autenticacion.usuarioActual();
    if (usuario) {
      void this.cargarPublicaciones(usuario._id);
    }
  }

  protected async cambiarMeGusta(id: string): Promise<void> {
    const publicacion = this.publicaciones().find((elemento) => elemento._id === id);
    const usuario = this.autenticacion.usuarioActual();
    if (!publicacion || !usuario || this.publicacionEnProceso()) {
      return;
    }

    this.publicacionEnProceso.set(id);
    const yaLeGusta = publicacion.meGusta.includes(usuario._id);
    try {
      const actualizada = await firstValueFrom(
        yaLeGusta
          ? this.publicacionesService.quitarMeGusta(id)
          : this.publicacionesService.darMeGusta(id),
      );
      this.reemplazarPublicacion(actualizada);
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos actualizar el Me gusta.'),
        'error',
        'No se pudo actualizar',
      );
    } finally {
      this.publicacionEnProceso.set(null);
    }
  }

  protected async solicitarEliminacion(id: string): Promise<void> {
    const confirmado = await this.modal.confirmar(
      'La publicación dejará de mostrarse en la comunidad.',
      '¿Dar de baja esta publicación?',
      'Dar de baja',
    );
    const usuario = this.autenticacion.usuarioActual();
    if (!confirmado || !usuario || this.publicacionEnProceso()) {
      return;
    }

    this.publicacionEnProceso.set(id);
    try {
      await firstValueFrom(this.publicacionesService.eliminarPublicacion(id));
      await this.cargarPublicaciones(usuario._id);
      this.modal.mostrar('La publicación fue dada de baja.', 'exito', 'Acción completada');
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos eliminar la publicación.'),
        'error',
        'No se pudo eliminar',
      );
    } finally {
      this.publicacionEnProceso.set(null);
    }
  }

  private async cargarPublicaciones(usuarioId: string): Promise<void> {
    this.cargandoPublicaciones.set(true);
    try {
      const respuesta = await firstValueFrom(
        this.publicacionesService.listarPublicaciones({
          ordenarPor: 'fecha',
          usuarioId,
          offset: 0,
          limit: 3,
          incluirComentarios: true,
          limiteComentarios: 3,
        }),
      );
      this.publicaciones.set(respuesta.publicaciones);
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos cargar tus publicaciones.'),
        'error',
        'Error al cargar tu actividad',
      );
    } finally {
      this.cargandoPublicaciones.set(false);
    }
  }

  private reemplazarPublicacion(actualizada: Publicacion): void {
    this.publicaciones.update((actuales) =>
      actuales.map((publicacion) =>
        publicacion._id === actualizada._id ? actualizada : publicacion,
      ),
    );
  }

  protected comentariosRecientes(publicacion: Publicacion): Comentario[] {
    return (publicacion.comentarios ?? []).filter(
      (comentario): comentario is Comentario =>
        typeof comentario === 'object' && comentario !== null,
    );
  }

  protected nombreAutorComentario(comentario: Comentario): string {
    return typeof comentario.autor === 'string'
      ? 'Bioquímico'
      : `${comentario.autor.nombre} ${comentario.autor.apellido}`;
  }

  protected rutaPerfilAutorComentario(comentario: Comentario): string | string[] | null {
    const autorId =
      typeof comentario.autor === 'string' ? comentario.autor : comentario.autor._id;
    if (!autorId) {
      return null;
    }
    return autorId === this.autenticacion.usuarioActual()?._id
      ? '/mi-perfil'
      : ['/perfil', autorId];
  }
}
