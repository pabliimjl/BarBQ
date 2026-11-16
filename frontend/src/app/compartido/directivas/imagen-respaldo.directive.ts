import { Directive, ElementRef, HostListener, inject, input, Renderer2 } from '@angular/core';

const IMAGEN_POR_DEFECTO = '/avatar-defecto.svg';

@Directive({
  selector: 'img[appImagenRespaldo]',
  standalone: true,
})
export class ImagenRespaldoDirective {
  readonly appImagenRespaldo = input(IMAGEN_POR_DEFECTO);
  private readonly elemento = inject(ElementRef<HTMLImageElement>);
  private readonly renderer = inject(Renderer2);
  private imagenDeRespaldoCargada = false;

  @HostListener('error')
  protegerImagen(): void {
    if (this.imagenDeRespaldoCargada) {
      return;
    }
    this.imagenDeRespaldoCargada = true;
    this.renderer.setAttribute(this.elemento.nativeElement, 'src', this.appImagenRespaldo());
  }
}
