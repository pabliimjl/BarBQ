import { crearAplicacion } from './crear-aplicacion.js';

async function bootstrap() {
  const app = await crearAplicacion();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
