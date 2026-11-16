import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'rolUsuario',
  standalone: true,
})
export class RolUsuarioPipe implements PipeTransform {
  transform(perfil: string | null | undefined): string {
    return perfil === 'administrador' ? 'Administrador' : 'Bioquímico';
  }
}
