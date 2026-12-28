import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  productoId: string;
  nombre: string;
  precio: number;
  imagen: string | null;
  cantidad: number;
  stock: number;
}

interface CartState {
  items: CartItem[];
  total: number;
  agregar: (producto: Omit<CartItem, "cantidad">, cantidad?: number) => void;
  cambiarCantidad: (productoId: string, cantidad: number) => void;
  quitar: (productoId: string) => void;
  vaciar: () => void;
}

const calcularTotal = (items: CartItem[]) =>
  items.reduce((total, item) => total + item.precio * item.cantidad, 0);

function esRegistro(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function esCartItem(value: unknown): value is CartItem {
  if (!esRegistro(value)) return false;
  return (
    typeof value.productoId === "string" &&
    typeof value.nombre === "string" &&
    typeof value.precio === "number" &&
    Number.isFinite(value.precio) &&
    (typeof value.imagen === "string" || value.imagen === null) &&
    typeof value.cantidad === "number" &&
    Number.isFinite(value.cantidad) &&
    typeof value.stock === "number" &&
    Number.isFinite(value.stock)
  );
}

function migrarEstadoCarrito(persistido: unknown): Partial<CartState> {
  if (!esRegistro(persistido)) return { items: [], total: 0 };

  const items = Array.isArray(persistido.items)
    ? persistido.items.filter(esCartItem)
    : [];

  return { items, total: calcularTotal(items) };
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      total: 0,
      agregar: (producto, cantidad = 1) =>
        set((state) => {
          if (producto.stock < 1) return state;
          const unidades = Math.max(1, Math.floor(cantidad));
          const existente = state.items.find(
            (item) => item.productoId === producto.productoId,
          );
          const limite = Math.min(producto.stock, 50);
          const items = existente
            ? state.items.map((item) =>
                item.productoId === producto.productoId
                  ? {
                      ...item,
                      nombre: producto.nombre,
                      precio: producto.precio,
                      imagen: producto.imagen,
                      stock: producto.stock,
                      cantidad: Math.min(item.cantidad + unidades, limite),
                    }
                  : item,
              )
            : [
                ...state.items,
                {
                  ...producto,
                  cantidad: Math.min(unidades, limite),
                },
              ];
          return { items, total: calcularTotal(items) };
        }),
      cambiarCantidad: (productoId, cantidad) =>
        set((state) => {
          const items = state.items.map((item) =>
            item.productoId === productoId
              ? {
                  ...item,
                  cantidad: Math.min(
                    Math.max(1, Math.floor(cantidad)),
                    Math.min(item.stock, 50),
                  ),
                }
              : item,
          );
          return { items, total: calcularTotal(items) };
        }),
      quitar: (productoId) =>
        set((state) => {
          const items = state.items.filter(
            (item) => item.productoId !== productoId,
          );
          return { items, total: calcularTotal(items) };
        }),
      vaciar: () => set({ items: [], total: 0 }),
    }),
    {
      name: "cart-storage",
      version: 1,
      migrate: migrarEstadoCarrito,
    },
  ),
);
