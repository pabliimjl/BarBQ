import { Component, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AutenticacionService } from '../../../../nucleo/servicios/autenticacion.service';

@Component({
  selector: 'app-barra-navegacion',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './barra-navegacion.component.html',
  styleUrl: './barra-navegacion.component.scss',
})
export class BarraNavegacionComponent {
  protected readonly autenticacion = inject(AutenticacionService);
  protected readonly menuMovilAbierto = signal(false);
  private readonly router = inject(Router);

  alternarMenuMovil(): void {
    this.menuMovilAbierto.update((abierto) => !abierto);
  }

  cerrarMenuMovil(): void {
    this.menuMovilAbierto.set(false);
  }

  @HostListener('document:keydown.escape')
  cerrarMenuConEscape(): void {
    this.cerrarMenuMovil();
  }

  cerrarSesion(): void {
    this.cerrarMenuMovil();
    this.autenticacion.cerrarSesion();
    void this.router.navigateByUrl('/login');
  }
}
