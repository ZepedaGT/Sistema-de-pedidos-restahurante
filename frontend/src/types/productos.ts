export type EstadoProducto = "ACTIVO" | "INACTIVO" | "AGOTADO";

export interface ImagenProducto {
  id: string;
  url_imagen: string;
  es_imagen_principal: boolean;
  orden_visualizacion: number;
}

export interface Producto {
  id: string;
  categoria_id: string | null;
  codigo_producto: string;
  nombre: string;
  descripcion: string | null;
  precio: number | string;
  existencia: number;
  estado: EstadoProducto;
  categorias: { id: string; nombre: string } | null;
  imagenes_productos: ImagenProducto[];
}

export interface ConsultaProductos {
  buscar?: string;
  categoria_id?: string;
  estado?: EstadoProducto;
  pagina?: number;
  limite?: number;
}

export interface ProductosPaginados {
  items: Producto[];
  total: number;
  pagina: number;
  limite: number;
  total_paginas: number;
}

export interface CrearProductoInput {
  codigo_producto: string;
  nombre: string;
  descripcion?: string;
  precio: number;
  existencia?: number;
  estado?: EstadoProducto;
  categoria_id?: string | null;
}

export type ActualizarProductoInput = Partial<
  Omit<CrearProductoInput, "existencia">
>;

export interface AjustarStockInput {
  tipo_movimiento: "ENTRADA" | "SALIDA";
  cantidad: number;
  motivo?: string;
}
