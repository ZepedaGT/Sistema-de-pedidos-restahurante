import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Usuario } from "../types/auth";
import { queryClient } from "../lib/queryClient";
import { useUiStore } from "./uiStore";

interface AuthState {
  usuario: Usuario | null;
  token: string | null;
  refreshToken: string | null;
  expiresAt: number | null;
  isAuthenticated: boolean;
  hasHydrated: boolean;
  setHasHydrated: (hasHydrated: boolean) => void;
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
  persist<AuthState, [], [], Partial<AuthState>>(
    (set) => ({
      usuario: null,
      token: null,
      refreshToken: null,
      expiresAt: null,
      isAuthenticated: false,
      hasHydrated: false,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),

      login: (usuario, token, refreshToken, expiresAt) =>
        set({
          usuario,
          token,
          refreshToken,
          expiresAt,
          isAuthenticated: true,
        }),
      logout: () => {
        queryClient.clear();
        useUiStore.getState().limpiar();
        set({
          usuario: null,
          token: null,
          refreshToken: null,
          expiresAt: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: "auth-storage", // clave en localStorage
      version: 2,
      partialize: (state) => ({
        usuario: state.usuario,
        token: state.token,
        refreshToken: state.refreshToken,
        expiresAt: state.expiresAt,
        isAuthenticated: state.isAuthenticated,
      }),
      migrate: (persisted) => ({
        ...migrarEstadoAuth(persisted),
        hasHydrated: false,
      }),
      onRehydrateStorage: () => (state) => state?.setHasHydrated(true), // clave en localStorage
    },
  ),
);
