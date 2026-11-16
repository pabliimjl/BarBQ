import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class ValidarObjectIdPipe implements PipeTransform<string, string> {
  transform(valor: string): string {
    if (!/^[\da-f]{24}$/i.test(valor)) {
      throw new BadRequestException('El identificador no es válido.');
    }
    return valor;
  }
}
