import { IsDateString, IsNotEmpty } from 'class-validator';

export class FiltrarEstadisticasDto {
  @IsDateString()
  @IsNotEmpty()
  fechaDesde: string;

  @IsDateString()
  @IsNotEmpty()
  fechaHasta: string;
}
