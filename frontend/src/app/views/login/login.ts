import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
})
export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly exito = signal<string | null>(
    this.router.currentNavigation()?.extras.state?.['mensaje'] ?? null,
  );

  protected readonly frmLogin = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  invalido(campo: 'correo' | 'password'): boolean {
    const control = this.frmLogin.controls[campo];
    return control.invalid && control.touched;
  }

  ingresar(): void {
    if (this.frmLogin.invalid) {
      this.frmLogin.markAllAsTouched();
      return;
    }

    const { correo, password } = this.frmLogin.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.exito.set(null);

    this.auth.login({ correo: correo.trim(), password }).subscribe({
      next: () => {
        this.enviando.set(false);
        const destino = this.ruta.snapshot.queryParamMap.get('returnUrl') ?? '/';
        this.router.navigateByUrl(destino);
      },
      error: (err) => {
        console.error(err);
        this.enviando.set(false);
        this.error.set(err.error?.mensaje ?? 'No se pudo iniciar sesión. Verifique el backend.');
      },
    });
  }
}
