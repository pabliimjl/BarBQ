import { Component, input } from '@angular/core';

@Component({
  selector: 'app-boton',
  standalone: true,
  templateUrl: './boton.component.html',
  styleUrl: './boton.component.scss',
})
export class BotonComponent {
  readonly texto = input.required<string>();
  readonly tipo = input<'button' | 'submit'>('button');
  readonly variante = input<'primario' | 'secundario' | 'texto'>('primario');
  readonly deshabilitado = input(false);
  readonly anchoCompleto = input(false);
}
