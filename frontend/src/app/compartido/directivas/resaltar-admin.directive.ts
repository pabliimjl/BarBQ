import { Directive, input } from '@angular/core';

@Directive({
  selector: '[appResaltarAdmin]',
  standalone: true,
  host: {
    '[class.resaltado-admin]': 'appResaltarAdmin()',
  },
})
export class ResaltarAdminDirective {
  readonly appResaltarAdmin = input(false);
}
