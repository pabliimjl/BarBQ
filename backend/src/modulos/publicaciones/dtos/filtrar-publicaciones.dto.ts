import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

export class FiltrarPublicacionesDto {
  @IsOptional()
  @IsIn(['fecha', 'meGusta'])
  ordenarPor: 'fecha' | 'meGusta' = 'fecha';

  @IsOptional()
  @IsMongoId()
  usuarioId?: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsOptional()
  @IsBoolean()
  incluirComentarios = false;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limiteComentarios = 3;
}
