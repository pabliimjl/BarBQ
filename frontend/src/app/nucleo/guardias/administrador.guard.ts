import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AutenticacionService } from '../servicios/autenticacion.service';
import { ModalServicio } from '../servicios/modal-servicio.service';

export const guardiaAdministrador: CanActivateFn = () => {
  const autenticacion = inject(AutenticacionService);
  const router = inject(Router);

  if (!autenticacion.estaAutenticado()) {
    return router.createUrlTree(['/login']);
  }
  if (autenticacion.usuarioActual()?.perfil === 'administrador') {
    return true;
  }

  inject(ModalServicio).mostrar(
    'Tu cuenta no tiene permisos para acceder al panel de administración.',
    'error',
    'Acceso restringido',
  );
  return router.createUrlTree(['/publicaciones']);
};
