import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AutenticacionService } from '../servicios/autenticacion.service';

export const interceptorErrorHttp: HttpInterceptorFn = (solicitud, siguiente) => {
  const autenticacion = inject(AutenticacionService);
  const router = inject(Router);
  return siguiente(solicitud).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        autenticacion.cerrarSesion();
        if (router.url !== '/login') {
          void router.navigateByUrl('/login');
        }
      }
      return throwError(() => error);
    }),
  );
};
