import type { IncomingMessage, RequestListener, ServerResponse } from 'node:http';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { crearAplicacion } from '../src/crear-aplicacion.js';

let promesaAplicacion: Promise<NestExpressApplication> | undefined;

async function obtenerAplicacion(): Promise<NestExpressApplication> {
  promesaAplicacion ??= (async () => {
    const app = await crearAplicacion();
    await app.init();
    return app;
  })();
  return promesaAplicacion;
}

export default async function manejarPeticion(
  solicitud: IncomingMessage,
  respuesta: ServerResponse,
): Promise<void> {
  const app = await obtenerAplicacion();
  const servidor = app.getHttpAdapter().getInstance() as RequestListener;
  servidor(solicitud, respuesta);
}
