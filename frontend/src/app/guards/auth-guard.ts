import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { Auth } from '../services/auth';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth);
  const rutas = inject(Router);

  const irAlLogin = rutas.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });

  if (!auth.nombre()) {
    return irAlLogin;
  }

  return auth.verificarSesion().pipe(map((activa) => (activa ? true : irAlLogin)));
};
