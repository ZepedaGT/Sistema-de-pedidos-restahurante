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
  token_seguimiento?: string;
  estado: string;
  estado_pago: string;
  total: string | number;
  fecha_creacion: string;
  direccion_entrega?: string;
  detalles_pedidos: DetallePedido[];
}

export type MetodoPago = "EFECTIVO" | "TRANSFERENCIA";
export type EstadoPago =
  "PENDIENTE" | "PAGADO" | "FALLIDO" | "REEMBOLSADO" | "CANCELADO";

export interface PedidoCliente {
  id: string;
  numero_pedido: string;
  estado: EstadoPedido;
  estado_pago: EstadoPago;
  metodo_pago: MetodoPago;
  total: string | number;
  fecha_creacion: string;
  tiene_comprobante: boolean;
  comprobante_fecha: string | null;
  direccion_entrega: string;
  detalles_pedidos: DetallePedido[];
}

export interface CrearPedidoInput {
  nombre_cliente?: string;
  correo_cliente?: string;
  direccion_id?: string;
  direccion_entrega?: string;
  telefono_entrega?: string;
  referencias_entrega?: string;
  metodo_pago: MetodoPago;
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
  usuario_id: string | null;
  nombre_cliente: string | null;
  correo_cliente: string | null;
  estado: EstadoPedido;
  estado_pago: EstadoPago;
  metodo_pago: MetodoPago;
  total: string | number;
  fecha_creacion: string;
  departamento_entrega: string;
  municipio_entrega: string;
  direccion_entrega: string;
  referencias_entrega: string | null;
  telefono_entrega: string;
  usuarios: { id: string; nombre_completo: string; correo: string } | null;
  detalles_pedidos: {
    nombre_producto: string;
    cantidad: number;
    subtotal: string | number;
  }[];
}

export interface PedidoInvitadoGuardado {
  numero_pedido: string;
  token_seguimiento: string;
  fecha_guardado: string;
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
