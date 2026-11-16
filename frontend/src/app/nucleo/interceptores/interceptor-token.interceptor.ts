import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AutenticacionService } from '../servicios/autenticacion.service';

export const interceptorToken: HttpInterceptorFn = (solicitud, siguiente) => {
  const token = inject(AutenticacionService).token();
  if (!token) {
    return siguiente(solicitud);
  }
  return siguiente(
    solicitud.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};
