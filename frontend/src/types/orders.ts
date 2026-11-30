export interface DetallePedido {
  nombre_producto: string;
  codigo_producto: string;
  cantidad: number;
  precio_unitario: string | number;
  subtotal: string | number;
}

export interface PedidoResumen {
  id?: string;
  numero_pedido: string;
  estado: string;
  estado_pago: string;
  total: string | number;
  fecha_creacion: string;
  direccion_entrega?: string;
  detalles_pedidos: DetallePedido[];
}

export interface CrearPedidoInput {
  departamento_entrega: string;
  municipio_entrega: string;
  direccion_entrega: string;
  telefono_entrega: string;
  referencias_entrega?: string;
  metodo_pago: "EFECTIVO" | "TRANSFERENCIA";
  items: { producto_id: string; cantidad: number }[];
}

export type EstadoPedido =
  | "PENDIENTE"
  | "CONFIRMADO"
  | "PREPARANDO"
  | "LISTO"
  | "EN_CAMINO"
  | "ENTREGADO"
  | "CANCELADO";

export interface PedidoAdmin {
  id: string;
  numero_pedido: string;
  estado: EstadoPedido;
  estado_pago: string;
  total: string | number;
  fecha_creacion: string;
  departamento_entrega: string;
  municipio_entrega: string;
  direccion_entrega: string;
  referencias_entrega: string | null;
  telefono_entrega: string;
  usuarios: { id: string; nombre_completo: string; correo: string };
  detalles_pedidos: {
    nombre_producto: string;
    cantidad: number;
    subtotal: string | number;
  }[];
}

export interface ConsultaAdminPedidos {
  estado?: EstadoPedido;
  pagina?: number;
  limite?: number;
}

export interface PedidosAdminPaginados {
  items: PedidoAdmin[];
  total: number;
  pagina: number;
  limite: number;
  total_paginas: number;
}
