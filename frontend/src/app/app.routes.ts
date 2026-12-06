import { Routes } from '@angular/router';
import { Home } from './views/home/home';
import { Login } from './views/login/login';
import { Registro } from './views/registro/registro';
import { authGuard } from './guards/auth-guard';

export const routes: Routes = [
  { path: '', component: Home, pathMatch: 'full', canActivate: [authGuard], title: 'Inicio' },
  { path: 'login', component: Login, title: 'Iniciar sesión' },
  { path: 'registro', component: Registro, title: 'Registro' },
  { path: '**', redirectTo: '' },
];
