import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import {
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
  ConsultaProductos,
  CrearProductoInput,
} from "../../types/productos";
import { invalidarFeature, productosKeys } from "../../lib/queryClient";

export const mensajeError = (e: unknown) =>
  mensajeBase(e, ERRORES_ADMIN);

export function useProductos(consulta: ConsultaProductos = {}) {
  return useQuery({
    queryKey: productosKeys.lista({ ...consulta, alcance: "catalogo" }),
    queryFn: () => listarProductos(consulta),
    placeholderData: keepPreviousData,
  });
}

export function useAdminProductos(consulta: ConsultaProductos = {}) {
  return useQuery({
    queryKey: productosKeys.lista({ ...consulta, alcance: "admin" }),
    queryFn: () => listarProductos(consulta, true),
    placeholderData: keepPreviousData,
  });
}

function useInvalidarProductos() {
  return () => invalidarFeature("productos");
}

export function useCrearProducto() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: (input: CrearProductoInput) => crearProducto(input),
    meta: { manejaError: true },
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
    meta: { manejaError: true },
    onSuccess: invalidar,
  });
}

export function useDesactivarProducto() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: (id: string) => desactivarProducto(id),
    meta: { manejaError: true },
    onSuccess: invalidar,
  });
}

export function useSubirImagenes() {
  const invalidar = useInvalidarProductos();
  return useMutation({
    mutationFn: ({ id, archivos }: { id: string; archivos: File[] }) =>
      subirImagenesProducto(id, archivos),
    meta: { manejaError: true },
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
