import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Auth } from '../../services/auth';
import { Usuario } from '../../services/usuario';
import { IUsuario } from '../../interfaces/iusuario';

@Component({
  selector: 'app-home',
  imports: [DatePipe],
  templateUrl: './home.html',
})
export class Home implements OnInit {
  private readonly servicio = inject(Usuario);
  private readonly router = inject(Router);
  protected readonly auth = inject(Auth);

  protected readonly lista = signal<IUsuario[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.servicio.todos().subscribe({
      next: (datos) => {
        this.lista.set(datos);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error(err);
        this.cargando.set(false);

        if (err.status === 401) {
          this.auth.limpiar();
          this.router.navigate(['/login']);
          return;
        }
        this.error.set('No se pudo cargar la lista de usuarios. Verifique el backend.');
      },
    });
  }
}
