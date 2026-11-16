import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AutenticacionModule } from './modulos/autenticacion/autenticacion.module.js';
import { PublicacionesModule } from './modulos/publicaciones/publicaciones.module.js';
import { UsuariosModule } from './modulos/usuarios/usuarios.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configuracion: ConfigService) => ({
        uri: configuracion.getOrThrow<string>('MONGODB_URI'),
      }),
    }),
    UsuariosModule,
    AutenticacionModule,
    PublicacionesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
