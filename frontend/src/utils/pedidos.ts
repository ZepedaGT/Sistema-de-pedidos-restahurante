import type { PedidoInvitadoGuardado } from "../types/orders";

export function codigoPedido(numero: string): string {
  return numero.length <= 8 ? numero : numero.slice(-5).toUpperCase();
}

export function fechaHora(fecha: string | Date): string {
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: "America/Guatemala",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(fecha));
}

const CLAVE_PEDIDOS_INVITADO = "pedidos-invitado";

export function obtenerPedidosInvitado(): PedidoInvitadoGuardado[] {
  const guardados = window.localStorage.getItem(CLAVE_PEDIDOS_INVITADO);
  if (!guardados) return [];

  const datos: unknown = JSON.parse(guardados);
  if (!Array.isArray(datos)) {
    throw new Error("El historial local de pedidos tiene un formato inválido.");
  }

  return datos.filter(
    (pedido): pedido is PedidoInvitadoGuardado =>
      typeof pedido === "object" &&
      pedido !== null &&
      "numero_pedido" in pedido &&
      typeof pedido.numero_pedido === "string" &&
      "token_seguimiento" in pedido &&
      typeof pedido.token_seguimiento === "string" &&
      "fecha_guardado" in pedido &&
      typeof pedido.fecha_guardado === "string",
  );
}

export function guardarPedidoInvitado(
  pedido: PedidoInvitadoGuardado,
): void {
  const anteriores = obtenerPedidosInvitado().filter(
    (guardado) => guardado.numero_pedido !== pedido.numero_pedido,
  );
  window.localStorage.setItem(
    CLAVE_PEDIDOS_INVITADO,
    JSON.stringify([pedido, ...anteriores].slice(0, 50)),
  );
}
