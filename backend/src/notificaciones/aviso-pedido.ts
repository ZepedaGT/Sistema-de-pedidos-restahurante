export interface AvisoPedido {
  numero_pedido: string;
  fecha: string;
  cliente: {
    nombre: string;
    telefono: string;
  };
  entrega: {
    departamento: string;
    municipio: string;
    direccion: string;
    referencias: string;
  };
  pago: {
    metodo: string;
    total: number;
  };
  items: Array<{
    nombre: string;
    cantidad: number;
    subtotal: number;
  }>;
  url_panel: string;
}

export interface AvisoBoleta {
  numero_pedido: string;
  nombre_cliente: string;
  total: number;
  url: string;
}
