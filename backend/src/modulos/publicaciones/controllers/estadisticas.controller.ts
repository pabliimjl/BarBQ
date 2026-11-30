import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { GuardiaAdministrador } from '../../../comun/guardias/guardia-administrador.guard.js';
import { JwtAuthGuard } from '../../../comun/guardias/jwt-auth.guard.js';
import { FiltrarEstadisticasDto } from '../dtos/filtrar-estadisticas.dto.js';
import { EstadisticasService } from '../services/estadisticas.service.js';

@Controller('publicaciones/estadisticas')
@UseGuards(JwtAuthGuard, GuardiaAdministrador)
export class EstadisticasController {
  constructor(private readonly estadisticasService: EstadisticasService) {}

  @Get('publicaciones-por-usuario')
  publicacionesPorUsuario(@Query() filtros: FiltrarEstadisticasDto) {
    return this.estadisticasService.publicacionesPorUsuario(filtros);
  }

  @Get('comentarios-en-tiempo')
  comentariosEnTiempo(@Query() filtros: FiltrarEstadisticasDto) {
    return this.estadisticasService.comentariosEnTiempo(filtros);
  }

  @Get('comentarios-por-publicacion')
  comentariosPorPublicacion(@Query() filtros: FiltrarEstadisticasDto) {
    return this.estadisticasService.comentariosPorPublicacion(filtros);
  }

  @Get('ingresos-por-usuario')
  ingresosPorUsuario(@Query() filtros: FiltrarEstadisticasDto) {
    return this.estadisticasService.ingresosPorUsuario(filtros);
  }

  @Get('visitas-a-mi-perfil')
  visitasAMiPerfil(@Query() filtros: FiltrarEstadisticasDto) {
    return this.estadisticasService.visitasAMiPerfil(filtros);
  }

  @Get('me-gusta-por-dia')
  meGustaPorDia(@Query() filtros: FiltrarEstadisticasDto) {
    return this.estadisticasService.meGustaPorDia(filtros);
  }
}
