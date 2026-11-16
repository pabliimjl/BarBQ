import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BotonComponent } from '../../../../compartido/ui/atomos/boton/boton.component';
import { CampoFormularioComponent } from '../../../../compartido/ui/atomos/campo-formulario/campo-formulario.component';
import { DatosNuevaPublicacion } from '../../../../nucleo/modelos/publicacion.model';

const TIPOS_IMAGEN_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANO_MAXIMO_IMAGEN = 5 * 1024 * 1024;

@Component({
  selector: 'app-formulario-publicacion',
  standalone: true,
  imports: [ReactiveFormsModule, BotonComponent, CampoFormularioComponent],
  templateUrl: './formulario-publicacion.component.html',
  styleUrl: './formulario-publicacion.component.scss',
})
export class FormularioPublicacionComponent {
  private readonly formularioConstructor = inject(NonNullableFormBuilder);
  private readonly destruir = inject(DestroyRef);
  private ultimaReinicializacion = 0;

  readonly enviando = input(false);
  readonly reinicio = input(0);
  readonly publicar = output<DatosNuevaPublicacion>();

  protected readonly archivoImagen = signal<File | null>(null);
  protected readonly previsualizacion = signal<string | null>(null);
  protected readonly errorArchivo = signal<string | null>(null);
  private readonly entradaImagen = viewChild<ElementRef<HTMLInputElement>>('entradaImagen');
  protected readonly formulario = this.formularioConstructor.group({
    titulo: ['', [Validators.required, Validators.maxLength(120)]],
    mensaje: ['', [Validators.required, Validators.maxLength(5000)]],
  });

  private readonly efectoReinicio = effect(() => {
    const revision = this.reinicio();
    if (revision > this.ultimaReinicializacion) {
      this.ultimaReinicializacion = revision;
      untracked(() => this.limpiarFormulario());
    }
  });

  constructor() {
    this.destruir.onDestroy(() => {
      const urlAnterior = this.previsualizacion();
      if (urlAnterior) {
        URL.revokeObjectURL(urlAnterior);
      }
    });
  }

  protected mensajeError(campo: 'titulo' | 'mensaje'): string | null {
    const control = this.formulario.controls[campo];
    if (!control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Este campo es obligatorio.';
    }
    if (control.hasError('maxlength')) {
      return campo === 'titulo'
        ? 'El título no puede superar 120 caracteres.'
        : 'El mensaje no puede superar 5000 caracteres.';
    }
    return null;
  }

  protected seleccionarImagen(evento: Event): void {
    const entrada = evento.target;
    if (!(entrada instanceof HTMLInputElement)) {
      return;
    }
    const archivo = entrada.files?.[0] ?? null;
    this.liberarPrevisualizacion();
    this.archivoImagen.set(null);
    this.errorArchivo.set(null);

    if (!archivo) {
      return;
    }
    if (!TIPOS_IMAGEN_PERMITIDOS.includes(archivo.type)) {
      this.errorArchivo.set('La imagen debe ser JPEG, PNG o WebP.');
      entrada.value = '';
      return;
    }
    if (archivo.size > TAMANO_MAXIMO_IMAGEN) {
      this.errorArchivo.set('La imagen debe pesar 5 MB o menos.');
      entrada.value = '';
      return;
    }

    this.archivoImagen.set(archivo);
    this.previsualizacion.set(URL.createObjectURL(archivo));
  }

  protected enviar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid || this.errorArchivo()) {
      return;
    }
    this.publicar.emit({
      ...this.formulario.getRawValue(),
      imagen: this.archivoImagen() ?? undefined,
    });
  }

  protected limpiarImagen(): void {
    this.liberarPrevisualizacion();
    this.archivoImagen.set(null);
    this.errorArchivo.set(null);
    const entrada = this.entradaImagen();
    if (entrada) {
      entrada.nativeElement.value = '';
    }
  }

  private limpiarFormulario(): void {
    this.formulario.reset();
    this.limpiarImagen();
  }

  private liberarPrevisualizacion(): void {
    const urlAnterior = this.previsualizacion();
    if (urlAnterior) {
      URL.revokeObjectURL(urlAnterior);
    }
    this.previsualizacion.set(null);
  }
}
