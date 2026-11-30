import { IsDateString, IsMongoId, IsOptional } from 'class-validator';

export class FiltrarEstadisticasDto {
  @IsOptional()
  @IsDateString()
  fechaDesde?: string;

  @IsOptional()
  @IsDateString()
  fechaHasta?: string;

  @IsOptional()
  @IsMongoId()
  usuarioId?: string;
}
