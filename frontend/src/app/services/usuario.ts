import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { IUsuario } from '../interfaces/iusuario';
import { API_URL } from './auth';

@Service()
export class Usuario {
  private readonly http = inject(HttpClient);

  todos(): Observable<IUsuario[]> {
    return this.http.get<IUsuario[]>(API_URL, {
      params: { accion: 'usuarios' },
      withCredentials: true,
    });
  }
}
