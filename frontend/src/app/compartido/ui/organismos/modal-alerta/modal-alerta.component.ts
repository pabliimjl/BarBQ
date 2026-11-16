import { Component, HostListener, inject } from '@angular/core';
import { ModalServicio } from '../../../../nucleo/servicios/modal-servicio.service';

@Component({
  selector: 'app-modal-alerta',
  standalone: true,
  templateUrl: './modal-alerta.component.html',
  styleUrl: './modal-alerta.component.scss',
})
export class ModalAlertaComponent {
  protected readonly modal = inject(ModalServicio);

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.modal.notificacion()) {
      this.modal.cerrar();
    }
  }
}
