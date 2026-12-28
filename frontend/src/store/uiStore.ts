import { create } from "zustand";

export type TipoToast = "exito" | "error" | "info";

export interface Toast {
  id: string;
  tipo: TipoToast;
  mensaje: string;
  duracion: number;
}

interface UiState {
  toasts: Toast[];
  agregar: (tipo: TipoToast, mensaje: string, duracion?: number) => void;
  quitar: (id: string) => void;
  limpiar: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  toasts: [],
  agregar: (tipo, mensaje, duracion = 4000) =>
    set((state) => ({
      toasts: [
        ...state.toasts,
        {
          id: `${Date.now()}-${Math.random()}`,
          tipo,
          mensaje,
          duracion,
        },
      ],
    })),
  quitar: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
  limpiar: () => set({ toasts: [] }),
}));
