import { Directive, ElementRef, HostListener, inject, input, Renderer2, signal } from '@angular/core';

@Directive({
  selector: 'button[appAlternarVisibilidadContrasena]',
  standalone: true,
  exportAs: 'appAlternarVisibilidadContrasena',
})
export class AlternarVisibilidadContrasenaDirective {
  readonly appAlternarVisibilidadContrasena = input.required<HTMLInputElement>();
  readonly visible = signal(false);

  private readonly boton = inject(ElementRef<HTMLButtonElement>);
  private readonly renderer = inject(Renderer2);

  @HostListener('click')
  alternar(): void {
    const mostrar = !this.visible();
    this.visible.set(mostrar);
    this.renderer.setProperty(this.appAlternarVisibilidadContrasena(), 'type', mostrar ? 'text' : 'password');
    this.renderer.setAttribute(
      this.boton.nativeElement,
      'aria-label',
      mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña',
    );
    this.renderer.setAttribute(this.boton.nativeElement, 'aria-pressed', String(mostrar));
  }
}
