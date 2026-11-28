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
    },
  ),
);
