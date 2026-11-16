import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AutenticacionService } from '../servicios/autenticacion.service';

export const guardiaAutenticacion: CanActivateFn = () => {
  const autenticacion = inject(AutenticacionService);
  const router = inject(Router);
  return autenticacion.estaAutenticado() ? true : router.createUrlTree(['/login']);
};
