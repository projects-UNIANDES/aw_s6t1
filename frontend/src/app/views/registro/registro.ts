import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';

function passwordsIguales(grupo: AbstractControl): ValidationErrors | null {
  const password = grupo.get('password')?.value;
  const confirmar = grupo.get('confirmar')?.value;
  return password === confirmar ? null : { noCoinciden: true };
}

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './registro.html',
})
export class Registro {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly frmRegistro = this.fb.nonNullable.group(
    {
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmar: ['', Validators.required],
    },
    { validators: passwordsIguales },
  );

  invalido(campo: 'nombre' | 'correo' | 'password' | 'confirmar'): boolean {
    const control = this.frmRegistro.controls[campo];
    return control.invalid && control.touched;
  }

  confirmacionInvalida(): boolean {
    const confirmar = this.frmRegistro.controls.confirmar;
    return confirmar.touched && (confirmar.invalid || this.frmRegistro.hasError('noCoinciden'));
  }

  registrar(): void {
    if (this.frmRegistro.invalid) {
      this.frmRegistro.markAllAsTouched();
      return;
    }

    const { nombre, correo, password } = this.frmRegistro.getRawValue();
    this.enviando.set(true);
    this.error.set(null);

    this.auth.registro({ nombre: nombre.trim(), correo: correo.trim(), password }).subscribe({
      next: () => {
        this.enviando.set(false);
        this.router.navigate(['/login'], {
          state: { mensaje: 'Registro exitoso. Ya puede iniciar sesión.' },
        });
      },
      error: (err) => {
        console.error(err);
        this.enviando.set(false);
        this.error.set(err.error?.mensaje ?? 'No se pudo completar el registro.');
      },
    });
  }
}
