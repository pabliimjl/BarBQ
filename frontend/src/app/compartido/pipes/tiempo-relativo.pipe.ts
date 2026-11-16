import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'tiempoRelativo',
  standalone: true,
})
export class TiempoRelativoPipe implements PipeTransform {
  transform(fecha: string | Date | null | undefined): string {
    if (!fecha) {
      return '';
    }

    const diferencia = Date.now() - new Date(fecha).getTime();
    if (!Number.isFinite(diferencia)) {
      return '';
    }
    if (diferencia < 60_000) {
      return 'hace unos segundos';
    }
    if (diferencia < 3_600_000) {
      return `hace ${Math.floor(diferencia / 60_000)} min`;
    }
    if (diferencia < 86_400_000) {
      return `hace ${Math.floor(diferencia / 3_600_000)} h`;
    }
    if (diferencia < 2_592_000_000) {
      return `hace ${Math.floor(diferencia / 86_400_000)} d`;
    }
    return new Intl.DateTimeFormat('es', { dateStyle: 'medium' }).format(new Date(fecha));
  }
}
