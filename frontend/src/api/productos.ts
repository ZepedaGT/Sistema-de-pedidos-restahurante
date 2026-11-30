import { api } from "./axios";
import type {
  ActualizarProductoInput,
  AjustarStockInput,
  ConsultaProductos,
  CrearProductoInput,
  Producto,
  ProductosPaginados,
} from "../types/productos";

function esObjeto(
  value: unknown,
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizarListaProductos(
  response: unknown,
  consulta: ConsultaProductos,
  admin: boolean,
): ProductosPaginados {
  let respuesta = response;
  let envoltura: Record<string, unknown> | null = null;
  let lista: unknown;
  for (let nivel = 0; nivel < 4; nivel += 1) {
    if (Array.isArray(respuesta)) {
      lista = respuesta;
      break;
    }
    if (!esObjeto(respuesta)) break;
    const items = respuesta.items ?? respuesta.productos ?? respuesta.results;
    if (Array.isArray(items)) {
      envoltura = respuesta;
      lista = items;
      break;
    }
    if (!("data" in respuesta)) break;
    envoltura = respuesta;
    respuesta = respuesta.data;
  }

  if (!Array.isArray(lista)) {
    throw new Error("La respuesta del catálogo tiene un formato inesperado.");
  }

  const pagina = consulta.pagina ?? 1;
  const limite = consulta.limite ?? 12;

  if (Array.isArray(respuesta)) {
    const termino = consulta.buscar?.trim().toLocaleLowerCase();
    const filtrados = (lista as Producto[]).filter((producto) => {
      if (consulta.estado && producto.estado !== consulta.estado) return false;
      if (!admin && producto.estado !== "ACTIVO") return false;
      if (
        consulta.categoria_id &&
        producto.categoria_id !== consulta.categoria_id
      ) {
        return false;
      }
      return (
        !termino ||
        producto.nombre.toLocaleLowerCase().includes(termino) ||
        producto.codigo_producto.toLocaleLowerCase().includes(termino)
      );
    });
    const total = filtrados.length;
    return {
      items: filtrados.slice((pagina - 1) * limite, pagina * limite),
      total,
      pagina,
      limite,
      total_paginas: Math.max(1, Math.ceil(total / limite)),
    };
  }

  const productos = lista as Producto[];
  const total =
    envoltura && typeof envoltura.total === "number"
      ? envoltura.total
      : productos.length;
  const paginaRespuesta =
    envoltura && typeof envoltura.pagina === "number"
      ? envoltura.pagina
      : pagina;
  const limiteRespuesta =
    envoltura && typeof envoltura.limite === "number"
      ? envoltura.limite
      : limite;
  const paginas =
    envoltura && typeof envoltura.total_paginas === "number"
      ? envoltura.total_paginas
      : Math.max(1, Math.ceil(total / limiteRespuesta));

  return {
    items: productos,
    total,
    pagina: paginaRespuesta,
    limite: limiteRespuesta,
    total_paginas: Math.max(1, paginas),
  };
}

export async function listarProductos(
  consulta: ConsultaProductos = {},
  admin = false,
) {
  const params: Record<string, string | number> = {};
  for (const [clave, valor] of Object.entries(consulta)) {
    if (typeof valor === "string") {
      const limpio = valor.trim();
      if (limpio) params[clave] = limpio;
    } else if (typeof valor === "number") {
      params[clave] = valor;
    }
  }

  const { data } = await api.get<unknown>(
    admin ? "/admin/productos" : "/productos",
    { params },
  );
  return normalizarListaProductos(data, consulta, admin);
}

export async function obtenerProducto(id: string, admin = false) {
  const { data } = await api.get<Producto>(
    `${admin ? "/admin/productos" : "/productos"}/${id}`,
  );
  return data;
}

export async function crearProducto(input: CrearProductoInput) {
  const { data } = await api.post<Producto>("/admin/productos", input);
  return data;
}

export async function actualizarProducto(
  id: string,
  input: ActualizarProductoInput,
) {
  const { data } = await api.patch<Producto>(`/admin/productos/${id}`, input);
  return data;
}

export async function desactivarProducto(id: string) {
  const { data } = await api.delete<{ mensaje: string }>(
    `/admin/productos/${id}`,
  );
  return data;
}

export async function ajustarStockProducto(
  id: string,
  input: AjustarStockInput,
) {
  const { data } = await api.post<Producto>(
    `/admin/productos/${id}/stock`,
    input,
  );
  return data;
}

export async function subirImagenesProducto(id: string, archivos: File[]) {
  const formData = new FormData();
  archivos.forEach((archivo) => formData.append("imagenes", archivo));
  const { data } = await api.post<Producto>(
    `/admin/productos/${id}/imagenes`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return data;
}

export async function marcarImagenPrincipal(
  productoId: string,
  imagenId: string,
) {
  const { data } = await api.patch<Producto>(
    `/admin/productos/${productoId}/imagenes/${imagenId}/principal`,
  );
  return data;
}

export async function reordenarImagenesProducto(
  productoId: string,
  orden: string[],
) {
  const { data } = await api.patch<Producto>(
    `/admin/productos/${productoId}/imagenes/orden`,
    { orden },
  );
  return data;
}

export async function eliminarImagenProducto(
  productoId: string,
  imagenId: string,
) {
  const { data } = await api.delete<Producto>(
    `/admin/productos/${productoId}/imagenes/${imagenId}`,
  );
  return data;
}
