import { api } from "./axios";
import type {
  ConsultaAdminPedidos,
  EstadoPedido,
  EstadoPago,
  CrearPedidoInput,
  PedidoCliente,
  PedidoResumen,
  PedidosAdminPaginados,
} from "../types/orders";

export async function createOrder(input: CrearPedidoInput) {
  const { data } = await api.post<PedidoResumen>("/pedidos", input);
  return data;
}

export async function trackOrder(consulta: { numero: string; token: string }) {
  const { data } = await api.get<PedidoResumen>("/pedidos/seguimiento", {
    params: consulta,
  });
  return data;
}

export async function getMyOrders(accessToken: string) {
  const { data } = await api.get<PedidoCliente[]>("/pedidos", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return data;
}

export async function uploadOrderReceipt(
  pedidoId: string,
  archivo: File,
  tokenSeguimiento?: string,
) {
  const formData = new FormData();
  formData.append("comprobante", archivo);
  const { data } = await api.post<{
    comprobante_fecha: string;
  }>(`/pedidos/${pedidoId}/boleta`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
      ...(tokenSeguimiento ? { "X-Order-Token": tokenSeguimiento } : {}),
    },
  });
  return data;
}

export async function getOrderReceipt(
  pedidoId: string,
  tokenSeguimiento?: string,
) {
  const { data } = await api.get<{
    comprobante_url: string;
    comprobante_fecha: string;
  }>(`/pedidos/${pedidoId}/boleta`, {
    headers: tokenSeguimiento
      ? { "X-Order-Token": tokenSeguimiento }
      : undefined,
  });
  return data;
}

export async function updatePaymentState(
  pedidoId: string,
  estado_pago: Extract<EstadoPago, "PENDIENTE" | "CANCELADO">,
) {
  const { data } = await api.patch<{ id: string; estado_pago: EstadoPago }>(
    `/admin/pedidos/${pedidoId}/pago`,
    { estado_pago },
  );
  return data;
}

export async function updateOrderState(
  pedidoId: string,
  estado: Extract<
    EstadoPedido,
    "PENDIENTE" | "PREPARANDO" | "EN_CAMINO" | "ENTREGADO"
  >,
) {
  const { data } = await api.patch<{ id: string; estado: EstadoPedido }>(
    `/admin/pedidos/${pedidoId}/estado`,
    { estado },
  );
  return data;
}

export async function getAdminOrders(consulta: ConsultaAdminPedidos = {}) {
  const params: Record<string, string | number> = {};
  for (const [clave, valor] of Object.entries(consulta)) {
    if (typeof valor === "string") {
      const limpio = valor.trim();
      if (limpio) params[clave] = limpio;
    } else if (typeof valor === "number") {
      params[clave] = valor;
    }
  }
  const { data } = await api.get<PedidosAdminPaginados>("/admin/pedidos", {
    params,
  });
  return data;
}
