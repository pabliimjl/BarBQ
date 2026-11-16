import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'app-avatar',
  standalone: true,
  templateUrl: './avatar.component.html',
  styleUrl: './avatar.component.scss',
})
export class AvatarComponent {
  readonly nombre = input.required<string>();
  readonly url = input<string | null>(null);
  readonly tamano = input<'normal' | 'grande'>('normal');
  protected readonly imagenFallida = signal(false);

  protected obtenerIniciales(): string {
    return this.nombre()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((parte) => parte.charAt(0).toUpperCase())
      .join('');
  }
}
