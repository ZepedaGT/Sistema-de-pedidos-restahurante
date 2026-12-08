import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ajustarStockProducto,
  actualizarProducto,
  crearProducto,
  desactivarProducto,
  eliminarImagenProducto,
  listarProductos,
  marcarImagenPrincipal,
  reordenarImagenesProducto,
  subirImagenesProducto,
} from "../../api/productos";
import { mensajeError as mensajeBase, ERRORES_ADMIN } from "../../api/errors";
import type {
  ActualizarProductoInput,
  AjustarStockInput,
  ConsultaProductos,
  CrearProductoInput,
} from "../../types/productos";

export const mensajeError = (e: unknown) =>
  mensajeBase(e, ERRORES_ADMIN);

export function useProductos(consulta: ConsultaProductos = {}) {
  return useQuery({
    queryKey: ["productos", "catalogo", consulta],
    queryFn: () => listarProductos(consulta),
  });
}

export function useAdminProductos(consulta: ConsultaProductos = {}) {
  return useQuery({
    queryKey: ["productos", "admin", consulta],
    queryFn: () => listarProductos(consulta, true),
  });
}

function useInvalidarProductos() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["productos"] });
}

export function useCrearProducto() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: (input: CrearProductoInput) => crearProducto(input),
    onSuccess: invalidar,
  });
}

export function useActualizarProducto() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: ActualizarProductoInput;
    }) => actualizarProducto(id, input),
    onSuccess: invalidar,
  });
}

export function useDesactivarProducto() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: (id: string) => desactivarProducto(id),
    onSuccess: invalidar,
  });
}

export function useAjustarStock() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: AjustarStockInput;
    }) => ajustarStockProducto(id, input),
    onSuccess: invalidar,
  });
}

export function useSubirImagenes() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: ({ id, archivos }: { id: string; archivos: File[] }) =>
      subirImagenesProducto(id, archivos),
    onSuccess: invalidar,
  });
}

export function useMarcarImagenPrincipal() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: ({
      productoId,
      imagenId,
    }: {
      productoId: string;
      imagenId: string;
    }) => marcarImagenPrincipal(productoId, imagenId),
    onSuccess: invalidar,
  });
}

export function useReordenarImagenes() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: ({
      productoId,
      orden,
    }: {
      productoId: string;
      orden: string[];
    }) => reordenarImagenesProducto(productoId, orden),
    onSuccess: invalidar,
  });
}

export function useEliminarImagen() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: ({
      productoId,
      imagenId,
    }: {
      productoId: string;
      imagenId: string;
    }) => eliminarImagenProducto(productoId, imagenId),
    onSettled: invalidar,
  });
}
