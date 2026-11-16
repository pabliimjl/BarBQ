import { Component, DestroyRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { BotonComponent } from '../../../../compartido/ui/atomos/boton/boton.component';
import { CampoFormularioComponent } from '../../../../compartido/ui/atomos/campo-formulario/campo-formulario.component';
import { AutenticacionService } from '../../../../nucleo/servicios/autenticacion.service';
import { ModalServicio } from '../../../../nucleo/servicios/modal-servicio.service';
import { obtenerMensajeHttp } from '../../../../nucleo/servicios/mensaje-http.util';
import {
  contrasenaFuerteValidator,
  contrasenasCoincidenValidator,
} from '../../../../nucleo/validadores/validadores-autenticacion';

const TIPOS_IMAGEN_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANO_MAXIMO_IMAGEN = 5 * 1024 * 1024;

@Component({
  selector: 'app-registro-pagina',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, BotonComponent, CampoFormularioComponent],
  templateUrl: './registro.pagina.html',
  styleUrl: './registro.pagina.scss',
})
export class RegistroPagina {
  private readonly formularioConstructor = inject(NonNullableFormBuilder);
  private readonly autenticacion = inject(AutenticacionService);
  private readonly modal = inject(ModalServicio);
  private readonly router = inject(Router);
  private readonly destruir = inject(DestroyRef);

  protected readonly enviando = signal(false);
  protected readonly errorEnvio = signal<string | null>(null);
  protected readonly errorArchivo = signal<string | null>(null);
  protected readonly archivoImagen = signal<File | null>(null);
  protected readonly previsualizacion = signal<string | null>(null);
  protected readonly formulario = this.formularioConstructor.group(
    {
      nombre: ['', [Validators.required, Validators.maxLength(80)]],
      apellido: ['', [Validators.required, Validators.maxLength(80)]],
      correo: ['', [Validators.required, Validators.email]],
      nombreUsuario: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
      contrasena: ['', [Validators.required, contrasenaFuerteValidator]],
      repetirContrasena: ['', Validators.required],
      fechaNacimiento: ['', Validators.required],
      descripcionBreve: ['', [Validators.required, Validators.maxLength(500)]],
    },
    { validators: contrasenasCoincidenValidator },
  );

  constructor() {
    this.destruir.onDestroy(() => {
      const urlAnterior = this.previsualizacion();
      if (urlAnterior) {
        URL.revokeObjectURL(urlAnterior);
      }
    });
  }

  protected mensajeError(campo: keyof typeof this.formulario.controls): string | null {
    const control = this.formulario.controls[campo];
    if (
      campo === 'repetirContrasena' &&
      control.touched &&
      this.formulario.hasError('contrasenasNoCoinciden')
    ) {
      return 'Las contraseñas no coinciden.';
    }
    if (!control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Este campo es obligatorio.';
    }
    if (control.hasError('email')) {
      return 'Ingresa un correo electrónico válido.';
    }
    if (control.hasError('minlength')) {
      return 'Debe tener al menos 3 caracteres.';
    }
    if (control.hasError('maxlength')) {
      return campo === 'descripcionBreve'
        ? 'La descripción no puede superar 500 caracteres.'
        : 'El texto supera la longitud permitida.';
    }
    if (control.hasError('contrasenaDebil')) {
      return 'Usa al menos 8 caracteres, una mayúscula y un número.';
    }
    return null;
  }

  protected seleccionarImagen(evento: Event): void {
    const entrada = evento.target;
    if (!(entrada instanceof HTMLInputElement)) {
      return;
    }
    const archivo = entrada.files?.[0] ?? null;
    const urlAnterior = this.previsualizacion();
    if (urlAnterior) {
      URL.revokeObjectURL(urlAnterior);
    }
    this.previsualizacion.set(null);
    this.archivoImagen.set(null);
    this.errorArchivo.set(null);

    if (!archivo) {
      return;
    }
    if (!TIPOS_IMAGEN_PERMITIDOS.includes(archivo.type)) {
      this.errorArchivo.set('El archivo debe ser una imagen JPEG, PNG o WebP.');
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

  protected async registrar(): Promise<void> {
    this.errorEnvio.set(null);
    this.formulario.markAllAsTouched();
    const imagenPerfil = this.archivoImagen();
    if (!imagenPerfil) {
      this.errorArchivo.set('Selecciona una imagen de perfil para continuar.');
    } else {
      this.errorArchivo.set(null);
    }
    if (this.formulario.invalid || !imagenPerfil) {
      return;
    }

    this.enviando.set(true);
    const datos = this.formulario.getRawValue();
    try {
      await firstValueFrom(
        this.autenticacion.registrar({
          nombre: datos.nombre,
          apellido: datos.apellido,
          correo: datos.correo,
          nombreUsuario: datos.nombreUsuario,
          contrasena: datos.contrasena,
          fechaNacimiento: datos.fechaNacimiento,
          descripcionBreve: datos.descripcionBreve,
          imagenPerfil,
        }),
      );
      this.modal.mostrar(
        'Tu perfil ya está listo. Te damos la bienvenida a la comunidad.',
        'exito',
        'Cuenta creada',
      );
      await this.router.navigateByUrl('/publicaciones');
    } catch (error: unknown) {
      const mensaje = obtenerMensajeHttp(
        error,
        'No pudimos crear tu cuenta. Inténtalo nuevamente.',
      );
      this.errorEnvio.set(mensaje);
      this.modal.mostrar(mensaje, 'error', 'No pudimos completar el registro');
    } finally {
      this.enviando.set(false);
    }
  }
}
