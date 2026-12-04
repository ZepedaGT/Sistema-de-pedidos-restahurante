import { api } from "./axios";
import type {
  ConsultaAdminPedidos,
  CrearPedidoInput,
  PedidoResumen,
  PedidosAdminPaginados,
} from "../types/orders";

export async function createOrder(input: CrearPedidoInput) {
  const { data } = await api.post<PedidoResumen>("/pedidos", input);
  return data;
}

export async function trackOrder(consulta: {
  numero: string;
  token: string;
}) {
  const { data } = await api.get<PedidoResumen>("/pedidos/seguimiento", {
    params: consulta,
  });
  return data;
}

export async function getMyOrders(accessToken: string) {
  const { data } = await api.get<PedidoResumen[]>("/pedidos", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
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
