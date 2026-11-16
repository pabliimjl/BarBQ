import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ModalServicio } from './modal-servicio.service';

const TIEMPO_HASTA_AVISO = 600_000;
const TIEMPO_RESTANTE_SESION = 300_000;

@Injectable({ providedIn: 'root' })
export class SesionTemporizadorService {
  private readonly modal = inject(ModalServicio);
  private readonly router = inject(Router);
  private temporizador: ReturnType<typeof setTimeout> | null = null;
  private avisoAbierto = false;
  private generacion = 0;

  iniciar(refrescar: () => Promise<boolean>, cerrarSesion: () => void): void {
    this.detener();
    const generacion = this.generacion;
    this.temporizador = setTimeout(() => {
      this.temporizador = null;
      void this.avisar(generacion, refrescar, cerrarSesion);
    }, TIEMPO_HASTA_AVISO);
  }

  detener(): void {
    this.generacion += 1;
    if (this.temporizador) {
      clearTimeout(this.temporizador);
      this.temporizador = null;
    }
    if (this.avisoAbierto) {
      this.avisoAbierto = false;
      this.modal.cancelarConfirmacion();
    }
  }

  private async avisar(
    generacion: number,
    refrescar: () => Promise<boolean>,
    cerrarSesion: () => void,
  ): Promise<void> {
    this.avisoAbierto = true;
    const extender = await this.modal.confirmar(
      'Tu sesión expirará en 5 minutos. ¿Deseas extenderla?',
      'Tu sesión está por expirar',
      'Extender sesión',
    );
    this.avisoAbierto = false;
    if (generacion !== this.generacion) {
      return;
    }
    if (extender) {
      const sesionRefrescada = await refrescar();
      if (sesionRefrescada || generacion !== this.generacion) {
        return;
      }
    }

    this.temporizador = setTimeout(() => {
      if (generacion !== this.generacion) {
        return;
      }
      this.temporizador = null;
      cerrarSesion();
      void this.router.navigateByUrl('/login');
    }, TIEMPO_RESTANTE_SESION);
  }
}
