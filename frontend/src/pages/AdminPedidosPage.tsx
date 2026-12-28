import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { mensajeError } from "../api/errors";
import { updateOrderState, updatePaymentState } from "../api/orders";
import { EstadoVacio } from "../components/ui/EstadoVacio";
import { AdminPedidoCard } from "../features/orders/AdminPedidoCard";
import { useAdminPedidos } from "../features/orders/useAdminPedidos";
import { useAuthStore } from "../store/authStore";
import type { PedidoAdmin, PedidosAdminPaginados } from "../types/orders";
import { codigoPedido } from "../utils/pedidos";
import "../features/orders/admin-pedidos.css";

export function AdminPedidosPage() {
  const queryClient = useQueryClient();
  const usuarioId = useAuthStore((state) => state.usuario?.id);
  const [pagina, setPagina] = useState(1);
  const [pedidoAbierto, setPedidoAbierto] = useState<string | null>(null);
  const [mensajePago, setMensajePago] = useState("");
  const [mensajeEstado, setMensajeEstado] = useState("");
  const actualizarEstado = useMutation({
    mutationFn: ({
      pedidoId,
      estado,
    }: {
      pedidoId: string;
      estado: "PENDIENTE" | "PREPARANDO" | "EN_CAMINO" | "ENTREGADO";
    }) => updateOrderState(pedidoId, estado),
    onSuccess: async () => {
      setMensajeEstado("Estado del pedido actualizado.");
      await queryClient.invalidateQueries({
        queryKey: ["admin-pedidos", usuarioId],
      });
    },
    onError: (error) => setMensajeEstado(mensajeError(error)),
  });
  const actualizarPago = useMutation({
    mutationFn: ({
      pedidoId,
      estadoPago,
    }: {
      pedidoId: string;
      estadoPago: "PENDIENTE" | "CANCELADO";
    }) => updatePaymentState(pedidoId, estadoPago),
    onSuccess: async () => {
      setMensajePago("Estado del pago actualizado.");
      await queryClient.invalidateQueries({
        queryKey: ["admin-pedidos", usuarioId],
      });
    },
    onError: (error) => setMensajePago(mensajeError(error)),
  });
  const pedidos = useAdminPedidos({ pagina, limite: 15 });

  const resultadosEnCache = queryClient.getQueriesData<PedidosAdminPaginados>({
    queryKey: ["admin-pedidos", usuarioId],
  });
  const resultado =
    pedidos.data ??
    resultadosEnCache.reduce<PedidosAdminPaginados | null>(
      (ultimo, [, data]) => data ?? ultimo,
      null,
    );
  const items = resultado?.items ?? [];
  const totalPaginas = resultado?.total_paginas ?? 1;

  return (
    <section className="admin-pedidos-page content-width">
      <header className="page-heading admin-pedidos-heading">
        <div>
          <span className="eyebrow">ADMINISTRACIÓN</span>
          <h1>
            Pedidos<span className="heading-period">.</span>
          </h1>
          <p>Consulta y actualiza los pedidos y sus datos de entrega.</p>
        </div>
        <Link className="button button--secondary" to="/admin">
          Productos
        </Link>
      </header>

      {pedidos.isPending && !resultado && (
        <div className="loading-state">Cargando pedidos…</div>
      )}
      {pedidos.isFetching && resultado && (
        <p className="admin-pedidos-actualizando" role="status">
          Actualizando pedidos…
        </p>
      )}
      {pedidos.isError && (
        <div className="form-alert form-alert--error" role="alert">
          {mensajeError(pedidos.error)}
          <button
            type="button"
            className="text-button"
            onClick={() => void pedidos.refetch()}
          >
            Reintentar
          </button>
        </div>
      )}
      {mensajeEstado && (
        <p
          className={`mb-3 text-sm ${actualizarEstado.isError ? "text-red-700" : "text-green-700"}`}
          role={actualizarEstado.isError ? "alert" : "status"}
        >
          {mensajeEstado}
        </p>
      )}
      {mensajePago && (
        <p
          className={`mb-3 text-sm ${actualizarPago.isError ? "text-red-700" : "text-green-700"}`}
          role={actualizarPago.isError ? "alert" : "status"}
        >
          {mensajePago}
        </p>
      )}

      {items.length > 0 && (
        <>
          <div className="admin-pedidos-lista">
            {items.map((pedido: PedidoAdmin) => (
              <AdminPedidoCard
                key={pedido.id}
                pedido={pedido}
                expandido={pedidoAbierto === pedido.id}
                deshabilitado={
                  actualizarEstado.isPending || actualizarPago.isPending
                }
                onAlternarDetalle={() =>
                  setPedidoAbierto((actual) =>
                    actual === pedido.id ? null : pedido.id,
                  )
                }
                onCambiarEstado={(estado) => {
                  setMensajeEstado("");
                  actualizarEstado.mutate({ pedidoId: pedido.id, estado });
                }}
                onCambiarPago={(estadoPago) => {
                  const confirmado = window.confirm(
                    `¿Cambiar el estado del pago del pedido ${codigoPedido(pedido.numero_pedido)} a ${estadoPago}?`,
                  );
                  if (!confirmado) return;
                  setMensajePago("");
                  actualizarPago.mutate({
                    pedidoId: pedido.id,
                    estadoPago,
                  });
                }}
              />
            ))}
          </div>

          <nav className="catalogo-paginacion" aria-label="Paginación pedidos">
            <button
              type="button"
              className="button button--secondary"
              disabled={pagina <= 1 || pedidos.isFetching}
              onClick={() => {
                setPagina((actual) => actual - 1);
                setPedidoAbierto(null);
              }}
            >
              Anterior
            </button>
            <span>
              Página {resultado?.pagina ?? pagina} de {totalPaginas}
            </span>
            <button
              type="button"
              className="button button--secondary"
              disabled={pagina >= totalPaginas || pedidos.isFetching}
              onClick={() => {
                setPagina((actual) => actual + 1);
                setPedidoAbierto(null);
              }}
            >
              Siguiente
            </button>
          </nav>
        </>
      )}

      {pedidos.isSuccess &&
        !pedidos.isPlaceholderData &&
        items.length === 0 && (
          <EstadoVacio
            titulo="Aún no hay pedidos"
            mensaje="Los pedidos aparecerán aquí cuando se registren."
          />
        )}
    </section>
  );
}
