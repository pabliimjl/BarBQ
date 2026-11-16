import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'truncarTexto',
  standalone: true,
})
export class TruncarTextoPipe implements PipeTransform {
  transform(texto: string | null | undefined, limite = 240): string {
    if (!texto || texto.length <= limite) {
      return texto ?? '';
    }
    return `${texto.slice(0, Math.max(0, limite)).trimEnd()}…`;
  }
}
