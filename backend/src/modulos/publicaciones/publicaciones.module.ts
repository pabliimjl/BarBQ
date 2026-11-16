import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AlmacenamientoImagenesModule } from '../../comun/almacenamiento-imagenes/almacenamiento-imagenes.module.js';
import { GuardiaAdministrador } from '../../comun/guardias/guardia-administrador.guard.js';
import { AutenticacionModule } from '../autenticacion/autenticacion.module.js';
import { UsuariosModule } from '../usuarios/usuarios.module.js';
import { PublicacionesController } from './controllers/publicaciones.controller.js';
import { ComentariosController } from './controllers/comentarios.controller.js';
import { ComentariosService } from './services/comentarios.service.js';
import { EstadisticasController } from './controllers/estadisticas.controller.js';
import { EstadisticasService } from './services/estadisticas.service.js';
import { PublicacionesService } from './services/publicaciones.service.js';
import {
  Publicacion,
  PublicacionSchema,
} from './schemas/publicacion.schema.js';
import { Comentario, ComentarioSchema } from './schemas/comentario.schema.js';

@Module({
  imports: [
    AutenticacionModule,
    UsuariosModule,
    AlmacenamientoImagenesModule,
    MongooseModule.forFeature([
      { name: Publicacion.name, schema: PublicacionSchema },
      { name: Comentario.name, schema: ComentarioSchema },
    ]),
  ],
  controllers: [
    PublicacionesController,
    ComentariosController,
    EstadisticasController,
  ],
  providers: [
    PublicacionesService,
    ComentariosService,
    EstadisticasService,
    GuardiaAdministrador,
  ],
})
export class PublicacionesModule {}
