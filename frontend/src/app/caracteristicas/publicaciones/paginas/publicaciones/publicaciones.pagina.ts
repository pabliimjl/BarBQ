import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { TarjetaPublicacionComponent } from '../../../../compartido/ui/organismos/tarjeta-publicacion/tarjeta-publicacion.component';
import { FormularioPublicacionComponent } from '../../componentes/formulario-publicacion/formulario-publicacion.component';
import {
  DatosNuevaPublicacion,
  FiltrosPublicaciones,
  Publicacion,
} from '../../../../nucleo/modelos/publicacion.model';
import { AutenticacionService } from '../../../../nucleo/servicios/autenticacion.service';
import { ModalServicio } from '../../../../nucleo/servicios/modal-servicio.service';
import { obtenerMensajeHttp } from '../../../../nucleo/servicios/mensaje-http.util';
import { PublicacionesService } from '../../../../nucleo/servicios/publicaciones.service';

const LIMITE_POR_PAGINA = 10;

@Component({
  selector: 'app-publicaciones-pagina',
  standalone: true,
  imports: [RouterLink, TarjetaPublicacionComponent, FormularioPublicacionComponent],
  templateUrl: './publicaciones.pagina.html',
  styleUrl: './publicaciones.pagina.scss',
})
export class PublicacionesPagina implements OnInit {
  private readonly autenticacion = inject(AutenticacionService);
  private readonly publicacionesService = inject(PublicacionesService);
  private readonly modal = inject(ModalServicio);

  protected readonly usuario = this.autenticacion.usuarioActual;
  protected readonly publicaciones = signal<Publicacion[]>([]);
  protected readonly total = signal(0);
  protected readonly offset = signal(0);
  protected readonly orden = signal<'fecha' | 'meGusta'>('fecha');
  protected readonly cargandoListado = signal(false);
  protected readonly creandoPublicacion = signal(false);
  protected readonly publicacionEnProceso = signal<string | null>(null);
  protected readonly reinicioFormulario = signal(0);
  protected readonly limite = LIMITE_POR_PAGINA;
  protected readonly paginasTotales = () => Math.max(1, Math.ceil(this.total() / this.limite));
  protected readonly paginaActual = () => Math.floor(this.offset() / this.limite) + 1;
  protected readonly tienePaginaAnterior = () => this.offset() > 0;
  protected readonly tienePaginaSiguiente = () => this.offset() + this.limite < this.total();

  ngOnInit(): void {
    void this.cargarPublicaciones();
  }

  protected cambiarOrden(evento: Event): void {
    const valor = (evento.target as HTMLSelectElement).value;
    if (valor !== 'fecha' && valor !== 'meGusta') {
      return;
    }
    this.orden.set(valor);
    this.offset.set(0);
    void this.cargarPublicaciones();
  }

  protected cambiarPagina(direccion: -1 | 1): void {
    const siguienteOffset = this.offset() + direccion * this.limite;
    if (siguienteOffset < 0 || siguienteOffset >= this.total()) {
      return;
    }
    this.offset.set(siguienteOffset);
    void this.cargarPublicaciones();
  }

  protected async crearPublicacion(datos: DatosNuevaPublicacion): Promise<void> {
    this.creandoPublicacion.set(true);
    try {
      await firstValueFrom(this.publicacionesService.crearPublicacion(datos));
      this.reinicioFormulario.update((revision) => revision + 1);
      this.offset.set(0);
      await this.cargarPublicaciones();
      this.modal.mostrar('Tu publicación ya está en la comunidad.', 'exito', 'Publicado');
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos crear la publicación. Inténtalo nuevamente.'),
        'error',
        'No se pudo publicar',
      );
    } finally {
      this.creandoPublicacion.set(false);
    }
  }

  protected async cambiarMeGusta(id: string): Promise<void> {
    const publicacion = this.publicaciones().find((elemento) => elemento._id === id);
    const usuario = this.usuario();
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
      'La publicación dejará de mostrarse en la comunidad. Esta acción no elimina tus otros aportes.',
      '¿Dar de baja esta publicación?',
      'Dar de baja',
    );
    if (!confirmado || this.publicacionEnProceso()) {
      return;
    }

    this.publicacionEnProceso.set(id);
    try {
      await firstValueFrom(this.publicacionesService.eliminarPublicacion(id));
      if (this.publicaciones().length === 1 && this.offset() > 0) {
        this.offset.set(Math.max(0, this.offset() - this.limite));
      }
      await this.cargarPublicaciones();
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

  private async cargarPublicaciones(): Promise<void> {
    this.cargandoListado.set(true);
    const filtros: FiltrosPublicaciones = {
      ordenarPor: this.orden(),
      offset: this.offset(),
      limit: this.limite,
    };
    try {
      const respuesta = await firstValueFrom(
        this.publicacionesService.listarPublicaciones(filtros),
      );
      this.publicaciones.set(respuesta.publicaciones);
      this.total.set(respuesta.total);
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos cargar las publicaciones.'),
        'error',
        'Error al cargar la comunidad',
      );
    } finally {
      this.cargandoListado.set(false);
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
