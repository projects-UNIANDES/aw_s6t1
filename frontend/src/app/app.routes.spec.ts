import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { API_URL, Auth } from './services/auth';
import { App } from './app';

const esperar = () => new Promise((resolve) => setTimeout(resolve, 0));
const usuarioAna = { id: 1, nombre: 'Ana Pérez', correo: 'ana@correo.com' };

describe('App routes (login, registro, home)', () => {
  let http: HttpTestingController;

  const escribir = (raiz: HTMLElement, id: string, valor: string) => {
    const input = raiz.querySelector(`#${id}`) as HTMLInputElement;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
  };

  const enviar = (raiz: HTMLElement) =>
    (raiz.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('home validates the session and then renders the users table', async () => {
    localStorage.setItem('usuario', 'Ana');
    const harness = await RouterTestingHarness.create();
    const navegacion = harness.navigateByUrl('/');
    await esperar();
    const sesion = http.expectOne(`${API_URL}?accion=sesion`);
    expect(sesion.request.withCredentials).toBe(true);
    sesion.flush({ activa: true, usuario: usuarioAna });
    await navegacion;
    await esperar();

    const usuarios = http.expectOne(`${API_URL}?accion=usuarios`);
    expect(usuarios.request.method).toBe('GET');
    expect(usuarios.request.withCredentials).toBe(true);
    usuarios.flush([
      { ...usuarioAna, fecha_registro: '2026-12-06 10:30:00' },
      { id: 2, nombre: '<b>x</b>', correo: 'x@correo.com', fecha_registro: '2026-12-06 11:00:00' },
    ]);
    await harness.fixture.whenStable();

    const vista = harness.routeNativeElement as HTMLElement;
    const filas = vista.querySelectorAll('tbody tr');
    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('Ana Pérez');
    expect(filas[0].textContent).toContain('06/12/2026 10:30');
    expect(filas[1].querySelector('b')).toBeNull();
    expect(vista.textContent).toContain('Bienvenido, Ana Pérez');
    expect(localStorage.getItem('usuario')).toBe('Ana Pérez');
  });

  it('home clears the stored user and goes to login when the users request returns 401', async () => {
    localStorage.setItem('usuario', 'Ana');
    const harness = await RouterTestingHarness.create();
    const navegacion = harness.navigateByUrl('/');
    await esperar();
    http.expectOne(`${API_URL}?accion=sesion`).flush({ activa: true, usuario: usuarioAna });
    await navegacion;
    await esperar();
    http
      .expectOne(`${API_URL}?accion=usuarios`)
      .flush({ mensaje: 'Debe iniciar sesión' }, { status: 401, statusText: 'Unauthorized' });
    await esperar();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/login');
    expect(localStorage.getItem('usuario')).toBeNull();
  });

  it('guard redirects to login and clears the stored user when the backend fails', async () => {
    localStorage.setItem('usuario', 'Ana');
    const harness = await RouterTestingHarness.create();
    const navegacion = harness.navigateByUrl('/');
    await esperar();
    http.expectOne(`${API_URL}?accion=sesion`).flush({}, { status: 500, statusText: 'Error' });
    await navegacion;

    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2F');
    expect(localStorage.getItem('usuario')).toBeNull();
  });

  it('login sends trimmed credentials, stores the name and goes to returnUrl', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/login?returnUrl=%2F');
    const vista = harness.routeNativeElement as HTMLElement;
    escribir(vista, 'correo', ' ana@correo.com ');
    escribir(vista, 'password', 'secreto1');
    enviar(vista);

    const login = http.expectOne(`${API_URL}?accion=login`);
    expect(login.request.body).toEqual({ correo: 'ana@correo.com', password: 'secreto1' });
    expect(login.request.withCredentials).toBe(true);
    login.flush({ estado: true, usuario: usuarioAna });
    await esperar();
    http.expectOne(`${API_URL}?accion=sesion`).flush({ activa: true, usuario: usuarioAna });
    await esperar();
    await esperar();
    http.expectOne(`${API_URL}?accion=usuarios`).flush([]);
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/');
    expect(localStorage.getItem('usuario')).toBe('Ana Pérez');
  });

  it('login shows the backend message and stores nothing on 401', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/login');
    const vista = harness.routeNativeElement as HTMLElement;
    escribir(vista, 'correo', 'ana@correo.com');
    escribir(vista, 'password', 'incorrecta');
    enviar(vista);
    http
      .expectOne(`${API_URL}?accion=login`)
      .flush(
        { estado: false, mensaje: 'Correo o contraseña incorrectos' },
        { status: 401, statusText: 'Unauthorized' },
      );
    await harness.fixture.whenStable();

    expect(vista.textContent).toContain('Correo o contraseña incorrectos');
    expect(localStorage.getItem('usuario')).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('login does not call the backend when the form is invalid', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/login');
    const vista = harness.routeNativeElement as HTMLElement;
    enviar(vista);
    await harness.fixture.whenStable();

    http.expectNone(`${API_URL}?accion=login`);
    expect(vista.querySelectorAll('.is-invalid').length).toBe(2);
  });

  it('registro goes to login with a success message, and shows the 409 message', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/registro');
    let vista = harness.routeNativeElement as HTMLElement;
    escribir(vista, 'nombre', ' Ana Pérez ');
    escribir(vista, 'correo', 'ana@correo.com');
    escribir(vista, 'password', 'secreto1');
    escribir(vista, 'confirmar', 'secreto1');
    enviar(vista);

    const registro = http.expectOne(`${API_URL}?accion=registro`);
    expect(registro.request.method).toBe('POST');
    expect(registro.request.body).toEqual({
      nombre: 'Ana Pérez',
      correo: 'ana@correo.com',
      password: 'secreto1',
    });
    registro.flush({ estado: true, id: 5 }, { status: 201, statusText: 'Created' });
    await esperar();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/login');
    vista = harness.routeNativeElement as HTMLElement;
    expect(vista.textContent).toContain('Registro exitoso. Ya puede iniciar sesión.');
    expect(localStorage.getItem('usuario')).toBeNull();

    await harness.navigateByUrl('/registro');
    vista = harness.routeNativeElement as HTMLElement;
    escribir(vista, 'nombre', 'Ana');
    escribir(vista, 'correo', 'ana@correo.com');
    escribir(vista, 'password', 'secreto1');
    escribir(vista, 'confirmar', 'secreto1');
    enviar(vista);
    http
      .expectOne(`${API_URL}?accion=registro`)
      .flush(
        { estado: false, mensaje: 'El correo ya está registrado' },
        { status: 409, statusText: 'Conflict' },
      );
    await harness.fixture.whenStable();

    expect(vista.textContent).toContain('El correo ya está registrado');
  });

  it('registro does not call the backend when the passwords do not match', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/registro');
    const vista = harness.routeNativeElement as HTMLElement;
    escribir(vista, 'nombre', 'Ana');
    escribir(vista, 'correo', 'ana@correo.com');
    escribir(vista, 'password', 'secreto1');
    escribir(vista, 'confirmar', 'secreto2');
    enviar(vista);
    await harness.fixture.whenStable();

    http.expectNone(`${API_URL}?accion=registro`);
    expect(vista.textContent).toContain('Las contraseñas no coinciden.');
  });

  it('navbar logout calls the backend, clears the stored user and goes to login', async () => {
    localStorage.setItem('usuario', 'Ana');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const raiz = fixture.nativeElement as HTMLElement;
    const boton = Array.from(raiz.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Cerrar sesión'),
    ) as HTMLButtonElement;
    boton.click();

    const logout = http.expectOne(`${API_URL}?accion=logout`);
    expect(logout.request.withCredentials).toBe(true);
    logout.flush({ estado: true });
    await esperar();
    await fixture.whenStable();

    expect(localStorage.getItem('usuario')).toBeNull();
    expect(TestBed.inject(Auth).nombre()).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(raiz.querySelector('nav')?.textContent).toContain('Iniciar sesión');
  });
});
