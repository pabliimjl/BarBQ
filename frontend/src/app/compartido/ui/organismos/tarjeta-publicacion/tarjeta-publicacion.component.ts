import { DatePipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { URL_API } from '../../../../nucleo/configuracion/api.config';
import { Publicacion } from '../../../../nucleo/modelos/publicacion.model';
import { ImagenRespaldoDirective } from '../../../directivas/imagen-respaldo.directive';
import { TiempoRelativoPipe } from '../../../pipes/tiempo-relativo.pipe';
import { TruncarTextoPipe } from '../../../pipes/truncar-texto.pipe';
import { AvatarComponent } from '../../atomos/avatar/avatar.component';

@Component({
  selector: 'app-tarjeta-publicacion',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    AvatarComponent,
    TiempoRelativoPipe,
    TruncarTextoPipe,
    ImagenRespaldoDirective,
  ],
  templateUrl: './tarjeta-publicacion.component.html',
  styleUrl: './tarjeta-publicacion.component.scss',
})
export class TarjetaPublicacionComponent {
  readonly publicacion = input.required<Publicacion>();
  readonly idUsuarioActual = input.required<string>();
  readonly perfilActual = input<'usuario' | 'administrador'>('usuario');
  readonly urlApi = input(URL_API);
  readonly enProceso = input(false);

  readonly cambiarMeGusta = output<string>();
  readonly eliminar = output<string>();

  protected readonly nombreAutor = computed(
    () => `${this.publicacion().autor.nombre} ${this.publicacion().autor.apellido}`,
  );
  protected readonly rutaPerfilAutor = computed(() =>
    this.publicacion().autor._id === this.idUsuarioActual()
      ? '/mi-perfil'
      : ['/perfil', this.publicacion().autor._id],
  );
  protected readonly urlImagenAutor = computed(() => {
    const url = this.publicacion().autor.urlImagenPerfil;
    return url ? new URL(url, this.urlApi()).toString() : null;
  });
  protected readonly urlImagenPublicacion = computed(() => {
    const url = this.publicacion().urlImagen;
    return url ? new URL(url, this.urlApi()).toString() : null;
  });
  protected readonly leGusta = computed(() =>
    this.publicacion().meGusta?.includes(this.idUsuarioActual()),
  );
  protected readonly puedeEliminar = computed(
    () =>
      this.publicacion().autor._id === this.idUsuarioActual() ||
      this.perfilActual() === 'administrador',
  );

  protected solicitarCambioMeGusta(): void {
    this.cambiarMeGusta.emit(this.publicacion()._id);
  }

  protected solicitarEliminacion(): void {
    this.eliminar.emit(this.publicacion()._id);
  }
}
