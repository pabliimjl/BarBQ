import { IsIn } from 'class-validator';
import { RegistroDto } from '../../autenticacion/dtos/registro.dto.js';

export class CrearUsuarioDto extends RegistroDto {
  @IsIn(['usuario', 'administrador'])
  perfil: 'usuario' | 'administrador';
}
