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
      migrate: (persisted, version) =>
        version === 2
          ? (persisted as AuthState)
          : ({
              ...(persisted as Partial<AuthState>),
              hasHydrated: false,
            } as AuthState),
      onRehydrateStorage: () => (state) => state?.setHasHydrated(true), // clave en localStorage
    },
  ),
);
