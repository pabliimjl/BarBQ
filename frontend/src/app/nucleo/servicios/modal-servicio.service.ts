import { Injectable, signal } from '@angular/core';

export type TipoNotificacion = 'exito' | 'error' | 'informacion';

export interface Notificacion {
  titulo: string;
  mensaje: string;
  tipo: TipoNotificacion;
  requiereConfirmacion?: boolean;
  textoConfirmacion?: string;
}

@Injectable({ providedIn: 'root' })
export class ModalServicio {
  readonly notificacion = signal<Notificacion | null>(null);
  private resolverConfirmacion: ((confirmado: boolean) => void) | null = null;

  mostrar(
    mensaje: string,
    tipo: TipoNotificacion = 'informacion',
    titulo = tipo === 'error' ? 'Revisa tus datos' : 'BarBQ',
  ): void {
    this.resolverConfirmacion?.(false);
    this.resolverConfirmacion = null;
    this.notificacion.set({ titulo, mensaje, tipo });
  }

  confirmar(
    mensaje: string,
    titulo = 'Confirmar acción',
    textoConfirmacion = 'Confirmar',
  ): Promise<boolean> {
    this.resolverConfirmacion?.(false);
    this.notificacion.set({
      titulo,
      mensaje,
      tipo: 'informacion',
      requiereConfirmacion: true,
      textoConfirmacion,
    });
    return new Promise((resolver) => {
      this.resolverConfirmacion = resolver;
    });
  }

  responderConfirmacion(confirmado: boolean): void {
    const resolver = this.resolverConfirmacion;
    this.resolverConfirmacion = null;
    this.notificacion.set(null);
    resolver?.(confirmado);
  }

  cancelarConfirmacion(): void {
    if (this.resolverConfirmacion) {
      this.responderConfirmacion(false);
    }
  }

  cerrar(): void {
    if (this.resolverConfirmacion) {
      this.responderConfirmacion(false);
    } else {
      this.notificacion.set(null);
    }
  }
}
