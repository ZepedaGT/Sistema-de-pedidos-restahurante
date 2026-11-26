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
  requiere_confirmacion?: boolean;
}

export interface UsuarioLogin {
  correo: string;
  password: string;
}
