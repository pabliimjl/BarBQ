import { FormControl, FormGroup } from '@angular/forms';
import {
  contrasenaFuerteValidator,
  contrasenasCoincidenValidator,
} from './validadores-autenticacion';

describe('validadores de autenticación', () => {
  it('acepta contraseñas con mayúscula, número y longitud mínima', () => {
    const control = new FormControl('BarBQ2026', contrasenaFuerteValidator);

    expect(control.valid).toBe(true);
  });

  it('rechaza contraseñas que no cumplen los requisitos', () => {
    const control = new FormControl('barbq2026', contrasenaFuerteValidator);

    expect(control.hasError('contrasenaDebil')).toBe(true);
  });

  it('detecta contraseñas de registro diferentes', () => {
    const formulario = new FormGroup(
      {
        contrasena: new FormControl('BarBQ2026'),
        repetirContrasena: new FormControl('BarBQ2025'),
      },
      contrasenasCoincidenValidator,
    );

    expect(formulario.hasError('contrasenasNoCoinciden')).toBe(true);
  });
});
