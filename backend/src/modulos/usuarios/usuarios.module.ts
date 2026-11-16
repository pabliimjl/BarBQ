import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AlmacenamientoImagenesModule } from '../../comun/almacenamiento-imagenes/almacenamiento-imagenes.module.js';
import { GuardiaAdministrador } from '../../comun/guardias/guardia-administrador.guard.js';
import { JwtAuthGuard } from '../../comun/guardias/jwt-auth.guard.js';
import { UsuariosController } from './controllers/usuarios.controller.js';
import { UsuariosService } from './services/usuarios.service.js';
import { Usuario, UsuarioSchema } from './schemas/usuario.schema.js';

@Module({
  imports: [
    AlmacenamientoImagenesModule,
    MongooseModule.forFeature([{ name: Usuario.name, schema: UsuarioSchema }]),
  ],
  controllers: [UsuariosController],
  providers: [UsuariosService, JwtAuthGuard, GuardiaAdministrador],
  exports: [MongooseModule, UsuariosService],
})
export class UsuariosModule {}
