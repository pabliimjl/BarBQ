import { Module } from '@nestjs/common';
import { AlmacenamientoImagenesService } from './almacenamiento-imagenes.service.js';

@Module({
  providers: [AlmacenamientoImagenesService],
  exports: [AlmacenamientoImagenesService],
})
export class AlmacenamientoImagenesModule {}
