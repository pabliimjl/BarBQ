import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { BotonComponent } from '../../../../compartido/ui/atomos/boton/boton.component';
import { CampoFormularioComponent } from '../../../../compartido/ui/atomos/campo-formulario/campo-formulario.component';
import { ModalServicio } from '../../../../nucleo/servicios/modal-servicio.service';
import { AutenticacionService } from '../../../../nucleo/servicios/autenticacion.service';
import { obtenerMensajeHttp } from '../../../../nucleo/servicios/mensaje-http.util';
import { contrasenaFuerteValidator } from '../../../../nucleo/validadores/validadores-autenticacion';

function correoOUsuarioValidator(valor: { value: unknown }) {
  const identificador = valor.value;
  if (typeof identificador !== 'string' || !identificador.includes('@')) {
    return null;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identificador) ? null : { correoInvalido: true };
}

@Component({
  selector: 'app-login-pagina',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, BotonComponent, CampoFormularioComponent],
  templateUrl: './login.pagina.html',
  styleUrl: './login.pagina.scss',
})
export class LoginPagina {
  private readonly formularioConstructor = inject(NonNullableFormBuilder);
  private readonly autenticacion = inject(AutenticacionService);
  private readonly modal = inject(ModalServicio);
  private readonly router = inject(Router);

  protected readonly enviando = signal(false);
  protected readonly errorEnvio = signal<string | null>(null);
  protected readonly formulario = this.formularioConstructor.group({
    identificador: ['', [Validators.required, correoOUsuarioValidator]],
    contrasena: ['', [Validators.required, contrasenaFuerteValidator]],
  });

  protected mensajeError(campo: 'identificador' | 'contrasena'): string | null {
    const control = this.formulario.controls[campo];
    if (!control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Este campo es obligatorio.';
    }
    if (control.hasError('correoInvalido')) {
      return 'Ingresa un correo válido o tu nombre de usuario.';
    }
    if (control.hasError('contrasenaDebil')) {
      return 'Usa al menos 8 caracteres, una mayúscula y un número.';
    }
    return null;
  }

  protected async iniciarSesion(): Promise<void> {
    this.errorEnvio.set(null);
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    const { identificador, contrasena } = this.formulario.getRawValue();
    const datos = identificador.includes('@')
      ? { correo: identificador, contrasena }
      : { nombreUsuario: identificador, contrasena };

    try {
      await firstValueFrom(this.autenticacion.iniciarSesion(datos));
      await this.router.navigateByUrl('/publicaciones');
    } catch (error: unknown) {
      const mensajeApi = obtenerMensajeHttp(
        error,
        'No pudimos iniciar sesión. Inténtalo nuevamente.',
      );
      const mensaje = /deshabilitad/i.test(mensajeApi)
        ? 'Tu cuenta está deshabilitada y no estás autorizado para iniciar sesión. Contacta a un administrador si necesitas recuperar el acceso.'
        : mensajeApi;
      this.errorEnvio.set(mensaje);
      this.modal.mostrar(mensaje, 'error', 'No pudimos iniciar sesión');
    } finally {
      this.enviando.set(false);
    }
  }
}
