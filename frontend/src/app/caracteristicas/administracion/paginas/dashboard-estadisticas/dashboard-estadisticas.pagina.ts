import { Component, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, firstValueFrom } from 'rxjs';
import {
  ConteoComentariosFecha,
  ConteoComentariosPublicacion,
  ConteoIngresosUsuario,
  ConteoMeGustaFecha,
  ConteoPublicacionesUsuario,
  ConteoVisitasPerfil,
} from '../../../../nucleo/modelos/administracion.model';
import { AdministracionService } from '../../../../nucleo/servicios/administracion.service';
import { ModalServicio } from '../../../../nucleo/servicios/modal-servicio.service';
import { obtenerMensajeHttp } from '../../../../nucleo/servicios/mensaje-http.util';

const COLORES_DONA = ['#168d7d', '#2d6d86', '#65ad9b', '#a8cfc4', '#d2a85c', '#7096b0'];
const CIRCUNFERENCIA_DONA = 251.327;

function fechaLocal(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

@Component({
  selector: 'app-dashboard-estadisticas-pagina',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './dashboard-estadisticas.pagina.html',
  styleUrl: './dashboard-estadisticas.pagina.scss',
})
export class DashboardEstadisticasPagina implements OnInit {
  private readonly formularioConstructor = inject(NonNullableFormBuilder);
  private readonly administracion = inject(AdministracionService);
  private readonly modal = inject(ModalServicio);
  private readonly hoy = new Date();
  private readonly primerDiaMes = new Date(this.hoy.getFullYear(), this.hoy.getMonth(), 1);

  protected readonly cargando = signal(false);
  protected readonly publicacionesPorUsuario = signal<ConteoPublicacionesUsuario[]>([]);
  protected readonly comentariosEnTiempo = signal<ConteoComentariosFecha[]>([]);
  protected readonly comentariosPorPublicacion = signal<ConteoComentariosPublicacion[]>([]);
  protected readonly ingresosPorUsuario = signal<ConteoIngresosUsuario[]>([]);
  protected readonly visitasAmiPerfil = signal<ConteoVisitasPerfil[]>([]);
  protected readonly meGustaPorDia = signal<ConteoMeGustaFecha[]>([]);
  protected readonly fechaDesdeInicial = fechaLocal(this.primerDiaMes);
  protected readonly fechaHastaInicial = fechaLocal(this.hoy);
  protected readonly formularioFechas = this.formularioConstructor.group({
    fechaDesde: [this.fechaDesdeInicial, Validators.required],
    fechaHasta: [this.fechaHastaInicial, Validators.required],
  });
  protected readonly coloresDona = COLORES_DONA;

  ngOnInit(): void {
    void this.cargarEstadisticas();
  }

  protected async cargarEstadisticas(): Promise<void> {
    this.formularioFechas.markAllAsTouched();
    if (this.formularioFechas.invalid || this.cargando()) {
      return;
    }

    const { fechaDesde, fechaHasta } = this.formularioFechas.getRawValue();
    if (fechaDesde > fechaHasta) {
      this.modal.mostrar(
        'La fecha inicial debe ser anterior o igual a la fecha final.',
        'error',
        'Rango de fechas inválido',
      );
      return;
    }

    this.cargando.set(true);
    try {
      const datos = await firstValueFrom(
        forkJoin({
          publicaciones: this.administracion.obtenerPublicacionesPorUsuario(fechaDesde, fechaHasta),
          comentarios: this.administracion.obtenerComentariosEnTiempo(fechaDesde, fechaHasta),
          comentariosPorPublicacion: this.administracion.obtenerComentariosPorPublicacion(
            fechaDesde,
            fechaHasta,
          ),
          ingresos: this.administracion.obtenerIngresosPorUsuario(fechaDesde, fechaHasta),
          visitas: this.administracion.obtenerVisitasAmiPerfil(fechaDesde, fechaHasta),
          meGusta: this.administracion.obtenerMeGustaPorDia(fechaDesde, fechaHasta),
        }),
      );
      this.publicacionesPorUsuario.set(datos.publicaciones);
      this.comentariosEnTiempo.set(datos.comentarios);
      this.comentariosPorPublicacion.set(datos.comentariosPorPublicacion);
      this.ingresosPorUsuario.set(datos.ingresos);
      this.visitasAmiPerfil.set(datos.visitas);
      this.meGustaPorDia.set(datos.meGusta);
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos cargar las estadísticas.'),
        'error',
        'Error al cargar estadísticas',
      );
    } finally {
      this.cargando.set(false);
    }
  }

  protected alturaBarra(valor: number): number {
    const maximo = Math.max(
      1,
      ...this.publicacionesPorUsuario().map((dato) => dato.cantidadPublicaciones),
    );
    return Math.max(4, (valor / maximo) * 170);
  }

  protected anchoGraficoBarras(): number {
    return Math.max(700, this.publicacionesPorUsuario().length * 82);
  }

  protected posicionBarra(indice: number): number {
    const espacio = this.anchoGraficoBarras() / Math.max(1, this.publicacionesPorUsuario().length);
    return espacio * indice + espacio / 2;
  }

  protected alturaPunto(valor: number): number {
    const maximo = Math.max(
      1,
      ...this.comentariosEnTiempo().map((dato) => dato.cantidadComentarios),
    );
    return 222 - (valor / maximo) * 170;
  }

  protected posicionPunto(indice: number): number {
    const longitud = this.comentariosEnTiempo().length;
    if (longitud <= 1) {
      return 50;
    }
    return 50 + (indice * (this.anchoGraficoLineas() - 100)) / (longitud - 1);
  }

  protected anchoGraficoLineas(): number {
    return Math.max(700, this.comentariosEnTiempo().length * 62);
  }

  protected trazoLineas(): string {
    return this.comentariosEnTiempo()
      .map(
        (dato, indice) =>
          `${indice === 0 ? 'M' : 'L'} ${this.posicionPunto(indice)} ${this.alturaPunto(dato.cantidadComentarios)}`,
      )
      .join(' ');
  }

  protected formatoFecha(fecha: string): string {
    return new Intl.DateTimeFormat('es', { day: '2-digit', month: 'short' }).format(
      new Date(`${fecha}T00:00:00`),
    );
  }

  protected totalComentariosPublicaciones(): number {
    return this.comentariosPorPublicacion().reduce(
      (total, dato) => total + dato.cantidadComentarios,
      0,
    );
  }

  protected trazoDona(indice: number): string {
    const total = this.totalComentariosPublicaciones();
    const actual = this.comentariosPorPublicacion()[indice]?.cantidadComentarios ?? 0;
    const segmento = total > 0 ? (actual / total) * CIRCUNFERENCIA_DONA : 0;
    return `${segmento} ${CIRCUNFERENCIA_DONA - segmento}`;
  }

  protected desplazamientoDona(indice: number): number {
    const total = this.totalComentariosPublicaciones();
    const anteriores = this.comentariosPorPublicacion()
      .slice(0, indice)
      .reduce((suma, dato) => suma + dato.cantidadComentarios, 0);
    return total > 0 ? -(anteriores / total) * CIRCUNFERENCIA_DONA : 0;
  }

  protected colorDona(indice: number): string {
    return this.coloresDona[indice % this.coloresDona.length];
  }

  protected alturaBarraIngresos(valor: number): number {
    const maximo = Math.max(
      1,
      ...this.ingresosPorUsuario().map((dato) => dato.cantidadIngresos),
    );
    return Math.max(4, (valor / maximo) * 170);
  }

  protected anchoGraficoIngresos(): number {
    return Math.max(700, this.ingresosPorUsuario().length * 82);
  }

  protected posicionBarraIngresos(indice: number): number {
    const espacio =
      this.anchoGraficoIngresos() / Math.max(1, this.ingresosPorUsuario().length);
    return espacio * indice + espacio / 2;
  }

  protected totalVisitas(): number {
    return this.visitasAmiPerfil().reduce(
      (total, dato) => total + dato.cantidadVisitas,
      0,
    );
  }

  protected trazoDonaVisitas(indice: number): string {
    const total = this.totalVisitas();
    const actual = this.visitasAmiPerfil()[indice]?.cantidadVisitas ?? 0;
    const segmento = total > 0 ? (actual / total) * CIRCUNFERENCIA_DONA : 0;
    return `${segmento} ${CIRCUNFERENCIA_DONA - segmento}`;
  }

  protected desplazamientoDonaVisitas(indice: number): number {
    const total = this.totalVisitas();
    const anteriores = this.visitasAmiPerfil()
      .slice(0, indice)
      .reduce((suma, dato) => suma + dato.cantidadVisitas, 0);
    return total > 0 ? -(anteriores / total) * CIRCUNFERENCIA_DONA : 0;
  }

  protected alturaPuntoMeGusta(valor: number): number {
    const maximo = Math.max(1, ...this.meGustaPorDia().map((dato) => dato.cantidadMeGusta));
    return 222 - (valor / maximo) * 170;
  }

  protected posicionPuntoMeGusta(indice: number): number {
    const longitud = this.meGustaPorDia().length;
    if (longitud <= 1) {
      return 50;
    }
    return 50 + (indice * (this.anchoGraficoMeGusta() - 100)) / (longitud - 1);
  }

  protected anchoGraficoMeGusta(): number {
    return Math.max(700, this.meGustaPorDia().length * 62);
  }

  protected trazoMeGusta(): string {
    return this.meGustaPorDia()
      .map(
        (dato, indice) =>
          `${indice === 0 ? 'M' : 'L'} ${this.posicionPuntoMeGusta(indice)} ${this.alturaPuntoMeGusta(dato.cantidadMeGusta)}`,
      )
      .join(' ');
  }
}
