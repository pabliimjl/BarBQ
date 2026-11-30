import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AvatarComponent } from '../../../../compartido/ui/atomos/avatar/avatar.component';
import { TarjetaPublicacionComponent } from '../../../../compartido/ui/organismos/tarjeta-publicacion/tarjeta-publicacion.component';
import { PerfilPublico } from '../../../../nucleo/modelos/usuario.model';
import { Publicacion } from '../../../../nucleo/modelos/publicacion.model';
import { URL_API } from '../../../../nucleo/configuracion/api.config';
import { AutenticacionService } from '../../../../nucleo/servicios/autenticacion.service';
import { ModalServicio } from '../../../../nucleo/servicios/modal-servicio.service';
import { obtenerMensajeHttp } from '../../../../nucleo/servicios/mensaje-http.util';
import { PublicacionesService } from '../../../../nucleo/servicios/publicaciones.service';
import { UsuariosService } from '../../../../nucleo/servicios/usuarios.service';

@Component({
  selector: 'app-perfil-publico-pagina',
  standalone: true,
  imports: [AvatarComponent, RouterLink, TarjetaPublicacionComponent],
  templateUrl: './perfil-publico.pagina.html',
  styleUrl: './perfil-publico.pagina.scss',
})
export class PerfilPublicoPagina implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destruir = inject(DestroyRef);
  private readonly autenticacion = inject(AutenticacionService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly publicacionesService = inject(PublicacionesService);
  private readonly modal = inject(ModalServicio);

  protected readonly usuarioActual = this.autenticacion.usuarioActual;
  protected readonly perfil = signal<PerfilPublico | null>(null);
  protected readonly publicaciones = signal<Publicacion[]>([]);
  protected readonly cargandoPerfil = signal(true);
  protected readonly cargandoPublicaciones = signal(false);
  protected readonly publicacionEnProceso = signal<string | null>(null);
  protected readonly urlImagen = () => {
    const url = this.perfil()?.urlImagenPerfil;
    return url ? new URL(url, URL_API).toString() : null;
  };
  private idPerfil = '';

  ngOnInit(): void {
    this.ruta.paramMap.pipe(takeUntilDestroyed(this.destruir)).subscribe((parametros) => {
      const id = parametros.get('id');
      const usuario = this.usuarioActual();
      if (!id) {
        void this.router.navigateByUrl('/publicaciones');
        return;
      }
      if (id === usuario?._id) {
        void this.router.navigateByUrl('/mi-perfil', { replaceUrl: true });
        return;
      }

      this.idPerfil = id;
      this.perfil.set(null);
      this.publicaciones.set([]);
      this.cargandoPerfil.set(true);
      void this.cargarPerfil(id);
    });
  }

  protected async cambiarMeGusta(id: string): Promise<void> {
    const publicacion = this.publicaciones().find((elemento) => elemento._id === id);
    const usuario = this.usuarioActual();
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
    const usuario = this.usuarioActual();
    if (usuario?.perfil !== 'administrador' || this.publicacionEnProceso()) {
      return;
    }
    const confirmado = await this.modal.confirmar(
      'La publicación dejará de mostrarse en la comunidad.',
      '¿Dar de baja esta publicación?',
      'Dar de baja',
    );
    if (!confirmado) {
      return;
    }

    this.publicacionEnProceso.set(id);
    try {
      await firstValueFrom(this.publicacionesService.eliminarPublicacion(id));
      await this.cargarPublicaciones(this.idPerfil);
      this.modal.mostrar('La publicación fue dada de baja.', 'exito', 'Acción completada');
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos dar de baja la publicación.'),
        'error',
        'No se pudo eliminar',
      );
    } finally {
      this.publicacionEnProceso.set(null);
    }
  }

  private async cargarPerfil(id: string): Promise<void> {
    try {
      const perfil = await firstValueFrom(this.usuariosService.obtenerPerfilPublico(id));
      if (id !== this.idPerfil) {
        return;
      }
      this.perfil.set(perfil);
      await this.cargarPublicaciones(id);
    } catch (error: unknown) {
      if (id === this.idPerfil) {
        this.modal.mostrar(
          obtenerMensajeHttp(error, 'No pudimos cargar este perfil.'),
          'error',
          'Perfil no disponible',
        );
        await this.router.navigateByUrl('/publicaciones');
      }
    } finally {
      if (id === this.idPerfil) {
        this.cargandoPerfil.set(false);
      }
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
      if (usuarioId === this.idPerfil) {
        this.publicaciones.set(respuesta.publicaciones);
      }
    } catch (error: unknown) {
      if (usuarioId === this.idPerfil) {
        this.modal.mostrar(
          obtenerMensajeHttp(error, 'No pudimos cargar las publicaciones de este perfil.'),
          'error',
          'Error al cargar actividad',
        );
      }
    } finally {
      if (usuarioId === this.idPerfil) {
        this.cargandoPublicaciones.set(false);
      }
    }
  }

  private reemplazarPublicacion(actualizada: Publicacion): void {
    this.publicaciones.update((actuales) =>
      actuales.map((publicacion) =>
        publicacion._id === actualizada._id ? actualizada : publicacion,
      ),
    );
  }
}
