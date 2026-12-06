export interface IUsuario {
  id: number;
  nombre: string;
  correo: string;
  fecha_registro?: string;
}

export interface ICredenciales {
  correo: string;
  password: string;
}

export interface IRegistro extends ICredenciales {
  nombre: string;
}

export interface IRespuestaLogin {
  estado: boolean;
  usuario: IUsuario;
}

export interface IRespuestaSesion {
  activa: boolean;
  usuario: IUsuario;
}

export interface IRespuesta {
  estado: boolean;
  id?: number;
  mensaje?: string;
}
