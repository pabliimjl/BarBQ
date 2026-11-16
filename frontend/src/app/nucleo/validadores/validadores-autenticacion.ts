import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const contrasenaFuerteValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const valor = control.value;
  if (typeof valor !== 'string' || !valor) {
    return null;
  }
  return /^(?=.*[A-Z])(?=.*\d).{8,}$/.test(valor) ? null : { contrasenaDebil: true };
};

export const contrasenasCoincidenValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const contrasena = control.get('contrasena')?.value;
  const repetirContrasena = control.get('repetirContrasena')?.value;
  if (!repetirContrasena) {
    return null;
  }
  return contrasena === repetirContrasena ? null : { contrasenasNoCoinciden: true };
};
