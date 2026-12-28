import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Usuario } from "../types/auth";

interface AuthState {
  usuario: Usuario | null;
  token: string | null;
  refreshToken: string | null;
  expiresAt: number | null;
  isAuthenticated: boolean;
  login: (
    usuario: Usuario,
    token: string,
    refreshToken: string | null,
    expiresAt: number | null,
  ) => void;
  logout: () => void;
}

function esRegistro(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function esUsuario(value: unknown): value is Usuario {
  if (!esRegistro(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.nombre_completo === "string" &&
    typeof value.correo === "string" &&
    (typeof value.imagen_perfil === "string" ||
      value.imagen_perfil === null) &&
    (value.rol === "CLIENTE" || value.rol === "ADMINISTRADOR") &&
    typeof value.esta_activo === "boolean"
  );
}

function migrarEstadoAuth(persistido: unknown): Partial<AuthState> {
  if (!esRegistro(persistido)) return {};

  const usuario = esUsuario(persistido.usuario) ? persistido.usuario : null;

  return {
    usuario,
    token: typeof persistido.token === "string" ? persistido.token : null,
    refreshToken:
      typeof persistido.refreshToken === "string"
        ? persistido.refreshToken
        : null,
    expiresAt:
      typeof persistido.expiresAt === "number" &&
      Number.isFinite(persistido.expiresAt)
        ? persistido.expiresAt
        : null,
    isAuthenticated:
      usuario !== null &&
      (typeof persistido.isAuthenticated === "boolean"
        ? persistido.isAuthenticated
        : true),
  };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      usuario: null,
      token: null,
      refreshToken: null,
      expiresAt: null,
      isAuthenticated: false,

      login: (usuario, token, refreshToken, expiresAt) =>
        set({
          usuario,
          token,
          refreshToken,
          expiresAt,
          isAuthenticated: true,
        }),

      logout: () =>
        set({
          usuario: null,
          token: null,
          refreshToken: null,
          expiresAt: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: "auth-storage", // clave en localStorage
      version: 1,
      migrate: migrarEstadoAuth,
    },
  ),
);
