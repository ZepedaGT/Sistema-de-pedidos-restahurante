import { api } from "./axios";
import type { PedidoResumen } from "../types/orders";

export async function trackOrder(orderNumber: string) {
  const { data } = await api.get<PedidoResumen>(
    `/pedidos/seguimiento/${encodeURIComponent(orderNumber)}`,
  );
  return data;
}

export async function getMyOrders(accessToken: string) {
  const { data } = await api.get<PedidoResumen[]>("/pedidos/mios", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return data;
}
