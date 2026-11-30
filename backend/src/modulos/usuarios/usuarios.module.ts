import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AlmacenamientoImagenesModule } from '../../comun/almacenamiento-imagenes/almacenamiento-imagenes.module.js';
import { GuardiaAdministrador } from '../../comun/guardias/guardia-administrador.guard.js';
import { JwtAuthGuard } from '../../comun/guardias/jwt-auth.guard.js';
import { UsuariosController } from './controllers/usuarios.controller.js';
import { PerfilPublicoController } from './controllers/perfil-publico.controller.js';
import { UsuariosService } from './services/usuarios.service.js';
import { Usuario, UsuarioSchema } from './schemas/usuario.schema.js';
import {
  VisitaPerfil,
  VisitaPerfilSchema,
} from './schemas/visita-perfil.schema.js';

@Module({
  imports: [
    AlmacenamientoImagenesModule,
    MongooseModule.forFeature([
      { name: Usuario.name, schema: UsuarioSchema },
      { name: VisitaPerfil.name, schema: VisitaPerfilSchema },
    ]),
  ],
  controllers: [UsuariosController, PerfilPublicoController],
  providers: [UsuariosService, JwtAuthGuard, GuardiaAdministrador],
  exports: [MongooseModule, UsuariosService],
})
export class UsuariosModule {}
