import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BarraNavegacionComponent } from './compartido/ui/organismos/barra-navegacion/barra-navegacion.component';
import { ModalAlertaComponent } from './compartido/ui/organismos/modal-alerta/modal-alerta.component';

@Component({
  imports: [RouterOutlet, BarraNavegacionComponent, ModalAlertaComponent],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
