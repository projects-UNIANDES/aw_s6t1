import { HttpClient } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, tap } from 'rxjs';
import {
  ICredenciales,
  IRegistro,
  IRespuesta,
  IRespuestaLogin,
  IRespuestaSesion,
} from '../interfaces/iusuario';

export const API_URL = 'http://localhost/aplicaciones_web/tareas/aw_s6t1/backend/api.php';

const CLAVE_USUARIO = 'usuario';

@Service()
export class Auth {
  private readonly http = inject(HttpClient);

  readonly nombre = signal<string | null>(localStorage.getItem(CLAVE_USUARIO));

  login(credenciales: ICredenciales): Observable<IRespuestaLogin> {
    return this.http
      .post<IRespuestaLogin>(API_URL, credenciales, {
        params: { accion: 'login' },
        withCredentials: true,
      })
      .pipe(tap((respuesta) => this.guardarNombre(respuesta.usuario.nombre)));
  }

  registro(datos: IRegistro): Observable<IRespuesta> {
    return this.http.post<IRespuesta>(API_URL, datos, { params: { accion: 'registro' } });
  }

  verificarSesion(): Observable<boolean> {
    return this.http
      .get<IRespuestaSesion>(API_URL, { params: { accion: 'sesion' }, withCredentials: true })
      .pipe(
        tap((respuesta) => this.guardarNombre(respuesta.usuario.nombre)),
        map(() => true),
        catchError(() => {
          this.limpiar();
          return of(false);
        }),
      );
  }

  logout(): Observable<IRespuesta> {
    return this.http
      .post<IRespuesta>(API_URL, {}, { params: { accion: 'logout' }, withCredentials: true })
      .pipe(finalize(() => this.limpiar()));
  }

  limpiar(): void {
    localStorage.removeItem(CLAVE_USUARIO);
    this.nombre.set(null);
  }

  private guardarNombre(nombre: string): void {
    localStorage.setItem(CLAVE_USUARIO, nombre);
    this.nombre.set(nombre);
  }
}
