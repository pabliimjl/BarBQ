import { FormControl } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { CampoFormularioComponent } from './campo-formulario.component';

describe('CampoFormularioComponent', () => {
  it('permite mostrar y volver a ocultar la contraseña', async () => {
    await TestBed.configureTestingModule({
      imports: [CampoFormularioComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(CampoFormularioComponent);
    fixture.componentRef.setInput('control', new FormControl('', { nonNullable: true }));
    fixture.componentRef.setInput('identificador', 'contrasena');
    fixture.componentRef.setInput('etiqueta', 'Contraseña');
    fixture.componentRef.setInput('tipo', 'password');
    fixture.detectChanges();

    const entrada = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    const boton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    expect(entrada.type).toBe('password');
    expect(boton.getAttribute('aria-label')).toBe('Mostrar contraseña');

    boton.click();
    fixture.detectChanges();

    expect(entrada.type).toBe('text');
    expect(boton.getAttribute('aria-label')).toBe('Ocultar contraseña');

    boton.click();
    fixture.detectChanges();

    expect(entrada.type).toBe('password');
  });
});
