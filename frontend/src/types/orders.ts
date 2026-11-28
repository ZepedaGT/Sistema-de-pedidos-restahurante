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
