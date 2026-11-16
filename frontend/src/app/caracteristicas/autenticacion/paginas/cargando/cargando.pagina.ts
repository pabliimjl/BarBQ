import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AutenticacionService } from '../../../../nucleo/servicios/autenticacion.service';

@Component({
  selector: 'app-cargando-pagina',
  standalone: true,
  templateUrl: './cargando.pagina.html',
  styleUrl: './cargando.pagina.scss',
})
export class CargandoPagina implements OnInit {
  private readonly autenticacion = inject(AutenticacionService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    void this.validarSesion();
  }

  private async validarSesion(): Promise<void> {
    if (!this.autenticacion.token()) {
      await this.router.navigateByUrl('/login', { replaceUrl: true });
      return;
    }

    try {
      await firstValueFrom(this.autenticacion.autorizarSesion());
      await this.router.navigateByUrl('/publicaciones', { replaceUrl: true });
    } catch {
      this.autenticacion.cerrarSesion();
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    }
  }
}
