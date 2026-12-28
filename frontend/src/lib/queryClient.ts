import {
  MutationCache,
  QueryCache,
  QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { mensajeError, normalizarError } from "../api/errors";
import { useUiStore } from "../store/uiStore";

const avisados = new Map<string, number>();

function onError(error: unknown, meta: Record<string, unknown> | undefined) {
  if (meta?.silencioso === true || meta?.manejaError === true) return;
  const normalized = normalizarError(error);
  if (normalized.requestId) {
    const ahora = Date.now();
    const ultimo = avisados.get(normalized.requestId) ?? 0;
    if (ahora - ultimo < 3000) return;
    avisados.set(normalized.requestId, ahora);
  }
  useUiStore
    .getState()
    .agregar("error", mensajeError(error), 5000);
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (fallos, error) => {
        const status = normalizarError(error).estado;
        if (status !== null && status >= 400 && status < 500) return false;
        return fallos < 2;
      },
      retryDelay: (intento) => Math.min(1000 * 2 ** intento, 3000),
    },
    mutations: { retry: 0 },
  },
  queryCache: new QueryCache({
    onError: (error, query) =>
      onError(error, query.meta as Record<string, unknown> | undefined),
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) =>
      onError(error, mutation.meta as Record<string, unknown> | undefined),
  }),
});

export const productosKeys = {
  todas: ["productos"] as const,
  listas: () => [...productosKeys.todas, "lista"] as const,
  lista: (consulta: object) => [...productosKeys.listas(), consulta] as const,
  detalle: (id: string) => [...productosKeys.todas, "detalle", id] as const,
};

export const pedidosKeys = {
  todas: ["pedidos"] as const,
  listas: () => [...pedidosKeys.todas, "lista"] as const,
  lista: (consulta: object) => [...pedidosKeys.listas(), consulta] as const,
  detalle: (id: string) => [...pedidosKeys.todas, "detalle", id] as const,
};

export async function invalidarFeature(
  feature: "productos" | "pedidos",
) {
  const key: QueryKey =
    feature === "productos" ? productosKeys.todas : pedidosKeys.todas;
  await queryClient.invalidateQueries({ queryKey: key });
}
