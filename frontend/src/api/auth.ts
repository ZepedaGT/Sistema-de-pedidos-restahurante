import { api } from "./axios";
import type {
  AuthSessionResponse,
  Usuario,
  UsuarioResponse,
} from "../types/auth";

export interface RegisterInput {
  nombre: string;
  correo: string;
  password: string;
}

export interface LoginInput {
  correo: string;
  password: string;
}

export async function register(input: RegisterInput) {
  const { data } = await api.post<UsuarioResponse>("/auth/register", input);
  return data;
}

export async function login(input: LoginInput) {
  const { data } = await api.post<AuthSessionResponse>("/auth/login", input);
  return data;
}

export async function refreshSession(refreshToken: string) {
  const { data } = await api.post<AuthSessionResponse>("/auth/refresh", {
    refresh_token: refreshToken,
  });
  return data;
}

export async function logout(refreshToken: string) {
  const { data } = await api.post<{ mensaje: string }>("/auth/logout", {
    refresh_token: refreshToken,
  });
  return data;
}

export async function resolveGoogleProfile(accessToken: string) {
  const { data } = await api.get<Usuario>("/auth/perfil", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return data;
}
