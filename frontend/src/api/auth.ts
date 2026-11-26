import { api } from "./axios";
import type { Usuario, UsuarioResponse } from "../types/auth";

export interface RegisterInput {
  nombre: string;
  correo: string;
  password: string;
}

export interface LoginInput {
  correo: string;
  password: string;
}

export interface AuthResponse {
  usuario: Usuario;
  access_token: string | null;
  requiere_confirmacion?: boolean;
}

export interface LoginResponse extends AuthResponse {
  access_token: string;
}

export async function register(input: RegisterInput) {
  const { data } = await api.post<UsuarioResponse>("/auth/register", input);
  return data;
}

export async function login(input: LoginInput) {
  const { data } = await api.post<LoginResponse>("/auth/login", input);
  return data;
}
