import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { PassportModule } from '@nestjs/passport';
import { AlmacenamientoImagenesModule } from '../../comun/almacenamiento-imagenes/almacenamiento-imagenes.module.js';
import { JwtAuthGuard } from '../../comun/guardias/jwt-auth.guard.js';
import { UsuariosModule } from '../usuarios/usuarios.module.js';
import { AutenticacionController } from './controllers/autenticacion.controller.js';
import { Ingreso, IngresoSchema } from './schemas/ingreso.schema.js';
import { AutenticacionService } from './services/autenticacion.service.js';
import { JwtStrategy } from './estrategias/jwt.strategy.js';

@Module({
  imports: [
    UsuariosModule,
    AlmacenamientoImagenesModule,
    MongooseModule.forFeature([
      { name: Ingreso.name, schema: IngresoSchema },
    ]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configuracion: ConfigService) => ({
        secret: configuracion.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
    }),
  ],
  controllers: [AutenticacionController],
  providers: [AutenticacionService, JwtStrategy, JwtAuthGuard],
  exports: [JwtAuthGuard, PassportModule],
})
export class AutenticacionModule {}
