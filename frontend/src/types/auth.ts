export interface Usuario {
  id: string;
  nombre_completo: string;
  correo: string;
  imagen_perfil: string | null;
  rol: "CLIENTE" | "ADMINISTRADOR";
  esta_activo: boolean;
}

export interface UsuarioResponse {
  usuario: Usuario;
  access_token: string | null;
  refresh_token: string | null;
  expires_at: number | null;
  requiere_confirmacion?: boolean;
}

export interface AuthSessionResponse extends UsuarioResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number | null;
}

export interface UsuarioLogin {
  correo: string;
  password: string;
}
