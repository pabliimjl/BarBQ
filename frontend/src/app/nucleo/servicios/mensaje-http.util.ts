import { HttpErrorResponse } from '@angular/common/http';

export function obtenerMensajeHttp(error: unknown, mensajeAlternativo: string): string {
  if (!(error instanceof HttpErrorResponse)) {
    return mensajeAlternativo;
  }
  const mensaje = error.error?.message;
  if (Array.isArray(mensaje)) {
    return mensaje.join(' ');
  }
  return typeof mensaje === 'string' ? mensaje : mensajeAlternativo;
}
