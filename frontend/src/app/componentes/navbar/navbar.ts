import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
})
export class Navbar {
  private readonly router = inject(Router);
  protected readonly auth = inject(Auth);

  cerrarSesion(): void {
    const irAlLogin = () => this.router.navigate(['/login']);
    this.auth.logout().subscribe({ next: irAlLogin, error: irAlLogin });
  }
}
