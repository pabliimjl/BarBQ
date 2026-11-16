import { Component, ElementRef, inject, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AutoFocoDirective } from '../../../../compartido/directivas/auto-foco.directive';
import { ImagenRespaldoDirective } from '../../../../compartido/directivas/imagen-respaldo.directive';
import { ResaltarAdminDirective } from '../../../../compartido/directivas/resaltar-admin.directive';
import { RolUsuarioPipe } from '../../../../compartido/pipes/rol-usuario.pipe';
import { BotonComponent } from '../../../../compartido/ui/atomos/boton/boton.component';
import { Usuario } from '../../../../nucleo/modelos/usuario.model';
import { DatosCrearUsuario } from '../../../../nucleo/modelos/administracion.model';
import { AdministracionService } from '../../../../nucleo/servicios/administracion.service';
import { ModalServicio } from '../../../../nucleo/servicios/modal-servicio.service';
import { obtenerMensajeHttp } from '../../../../nucleo/servicios/mensaje-http.util';
import {
  contrasenaFuerteValidator,
  contrasenasCoincidenValidator,
} from '../../../../nucleo/validadores/validadores-autenticacion';
import { URL_API } from '../../../../nucleo/configuracion/api.config';

const TIPOS_IMAGEN_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANO_MAXIMO_IMAGEN = 5 * 1024 * 1024;

@Component({
  selector: 'app-dashboard-usuarios-pagina',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    AutoFocoDirective,
    ImagenRespaldoDirective,
    ResaltarAdminDirective,
    RolUsuarioPipe,
    BotonComponent,
  ],
  templateUrl: './dashboard-usuarios.pagina.html',
  styleUrl: './dashboard-usuarios.pagina.scss',
})
export class DashboardUsuariosPagina implements OnDestroy, OnInit {
  private readonly formularioConstructor = inject(NonNullableFormBuilder);
  private readonly administracion = inject(AdministracionService);
  private readonly modal = inject(ModalServicio);
  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly cargando = signal(true);
  protected readonly creando = signal(false);
  protected readonly usuarioEnProceso = signal<string | null>(null);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly errorArchivo = signal<string | null>(null);
  protected readonly archivoImagen = signal<File | null>(null);
  protected readonly previsualizacion = signal<string | null>(null);
  protected readonly urlApi = URL_API;
  protected readonly entradaImagen =
    viewChild.required<ElementRef<HTMLInputElement>>('entradaImagen');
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
      perfil: ['usuario' as 'usuario' | 'administrador', Validators.required],
    },
    { validators: contrasenasCoincidenValidator },
  );

  ngOnDestroy(): void {
    const urlAnterior = this.previsualizacion();
    if (urlAnterior) {
      URL.revokeObjectURL(urlAnterior);
    }
  }

  ngOnInit(): void {
    void this.cargarUsuarios();
  }

  protected urlImagenUsuario(url: string): string {
    return new URL(url, this.urlApi).toString();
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
      this.errorArchivo.set('La imagen debe ser JPEG, PNG o WebP.');
    } else if (archivo.size > TAMANO_MAXIMO_IMAGEN) {
      this.errorArchivo.set('La imagen debe pesar 5 MB o menos.');
    } else {
      this.archivoImagen.set(archivo);
      this.previsualizacion.set(URL.createObjectURL(archivo));
      return;
    }
    entrada.value = '';
  }

  protected async crearUsuario(): Promise<void> {
    this.formulario.markAllAsTouched();
    const archivo = this.archivoImagen();
    if (!archivo) {
      this.errorArchivo.set('Selecciona una imagen de perfil para continuar.');
    }
    if (this.formulario.invalid || !archivo || this.creando()) {
      return;
    }

    this.creando.set(true);
    const valores = this.formulario.getRawValue();
    const datos: DatosCrearUsuario = {
      nombre: valores.nombre,
      apellido: valores.apellido,
      correo: valores.correo,
      nombreUsuario: valores.nombreUsuario,
      contrasena: valores.contrasena,
      fechaNacimiento: valores.fechaNacimiento,
      descripcionBreve: valores.descripcionBreve,
      perfil: valores.perfil,
      imagenPerfil: archivo,
    };

    try {
      const usuario = await firstValueFrom(this.administracion.crearUsuario(datos));
      this.usuarios.update((actuales) => [usuario, ...actuales]);
      this.limpiarFormulario();
      this.modal.mostrar('El usuario fue creado correctamente.', 'exito', 'Alta completada');
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos crear el usuario.'),
        'error',
        'No se pudo crear el usuario',
      );
    } finally {
      this.creando.set(false);
    }
  }

  protected async cambiarEstado(usuario: Usuario): Promise<void> {
    if (this.usuarioEnProceso()) {
      return;
    }
    if (usuario.estaActivo) {
      const confirmado = await this.modal.confirmar(
        `La cuenta de @${usuario.nombreUsuario} quedará deshabilitada y no podrá iniciar sesión.`,
        '¿Deshabilitar este usuario?',
        'Deshabilitar',
      );
      if (!confirmado) {
        return;
      }
    }

    this.usuarioEnProceso.set(usuario._id);
    try {
      const actualizado = await firstValueFrom(
        usuario.estaActivo
          ? this.administracion.deshabilitarUsuario(usuario._id)
          : this.administracion.habilitarUsuario(usuario._id),
      );
      this.usuarios.update((actuales) =>
        actuales.map((elemento) => (elemento._id === actualizado._id ? actualizado : elemento)),
      );
      this.modal.mostrar(
        usuario.estaActivo ? 'El usuario fue deshabilitado.' : 'El usuario fue habilitado.',
        'exito',
        'Estado actualizado',
      );
    } catch (error: unknown) {
      this.modal.mostrar(
        obtenerMensajeHttp(error, 'No pudimos actualizar el estado del usuario.'),
        'error',
        'No se pudo actualizar',
      );
    } finally {
      this.usuarioEnProceso.set(null);
    }
  }

  private async cargarUsuarios(): Promise<void> {
    this.cargando.set(true);
    this.errorCarga.set(null);
    try {
      const usuarios = await firstValueFrom(this.administracion.listarUsuarios());
      this.usuarios.set(usuarios);
    } catch (error: unknown) {
      const mensaje = obtenerMensajeHttp(error, 'No pudimos cargar los usuarios.');
      this.errorCarga.set(mensaje);
      this.modal.mostrar(mensaje, 'error', 'Error al cargar usuarios');
    } finally {
      this.cargando.set(false);
    }
  }

  private limpiarFormulario(): void {
    const urlAnterior = this.previsualizacion();
    if (urlAnterior) {
      URL.revokeObjectURL(urlAnterior);
    }
    this.previsualizacion.set(null);
    this.archivoImagen.set(null);
    this.errorArchivo.set(null);
    this.formulario.reset({
      nombre: '',
      apellido: '',
      correo: '',
      nombreUsuario: '',
      contrasena: '',
      repetirContrasena: '',
      fechaNacimiento: '',
      descripcionBreve: '',
      perfil: 'usuario',
    });
    this.entradaImagen().nativeElement.value = '';
  }
}
