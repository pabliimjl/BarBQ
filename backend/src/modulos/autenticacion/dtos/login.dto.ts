import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class LoginDto {
  @IsOptional()
  @IsEmail()
  correo?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nombreUsuario?: string;

  @IsString()
  @IsNotEmpty()
  contrasena: string;
}
