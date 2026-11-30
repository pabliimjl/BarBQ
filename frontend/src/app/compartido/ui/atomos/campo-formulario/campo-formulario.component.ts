import { Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AlternarVisibilidadContrasenaDirective } from '../../../directivas/alternar-visibilidad-contrasena.directive';

@Component({
  selector: 'app-campo-formulario',
  standalone: true,
  imports: [ReactiveFormsModule, AlternarVisibilidadContrasenaDirective],
  templateUrl: './campo-formulario.component.html',
  styleUrl: './campo-formulario.component.scss',
})
export class CampoFormularioComponent {
  readonly control = input.required<FormControl<string>>();
  readonly identificador = input.required<string>();
  readonly etiqueta = input.required<string>();
  readonly tipo = input<'text' | 'email' | 'password' | 'date' | 'textarea'>('text');
  readonly marcador = input('');
  readonly autocomplete = input('');
  readonly error = input<string | null>(null);
}
