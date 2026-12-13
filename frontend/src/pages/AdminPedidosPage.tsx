import { useState, type KeyboardEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { mensajeError } from "../api/errors";
import { updatePaymentState } from "../api/orders";
import { EstadoVacio } from "../components/ui/EstadoVacio";
import { useAdminPedidos } from "../features/orders/useAdminPedidos";
import { useAuthStore } from "../store/authStore";
import type {
  EstadoPedido,
  PedidoAdmin,
  PedidosAdminPaginados,
} from "../types/orders";
import { codigoPedido, fechaHora } from "../utils/pedidos";
import "../features/orders/admin-pedidos.css";

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

const ESTADOS: { value: EstadoPedido; label: string }[] = [
  { value: "PENDIENTE", label: "Pendiente" },
  { value: "CONFIRMADO", label: "Confirmado" },
  { value: "PREPARANDO", label: "Preparando" },
  { value: "LISTO", label: "Listo" },
  { value: "EN_CAMINO", label: "En camino" },
  { value: "ENTREGADO", label: "Entregado" },
  { value: "CANCELADO", label: "Cancelado" },
];

export function AdminPedidosPage() {
  const queryClient = useQueryClient();
  const usuarioId = useAuthStore((state) => state.usuario?.id);
  const [estado, setEstado] = useState<EstadoPedido | "">("");
  const [pagina, setPagina] = useState(1);
  const [pedidoAbierto, setPedidoAbierto] = useState<string | null>(null);
  const [mensajePago, setMensajePago] = useState("");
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
  const pedidos = useAdminPedidos({
    estado: estado || undefined,
    pagina,
    limite: 15,
  });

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

  const alternarDetalle = (id: string) => {
    setPedidoAbierto((actual) => (actual === id ? null : id));
  };

  const abrirConTeclado = (
    event: KeyboardEvent<HTMLTableRowElement>,
    id: string,
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      alternarDetalle(id);
    }
  };

  return (
    <section className="admin-pedidos-page content-width">
      <header className="page-heading admin-pedidos-heading">
        <div>
          <span className="eyebrow">ADMINISTRACIÓN</span>
          <h1>
            Pedidos<span className="heading-period">.</span>
          </h1>
          <p>Consulta pedidos, clientes, pagos y datos de entrega.</p>
        </div>
        <Link className="button button--secondary" to="/admin">
          Productos
        </Link>
      </header>

      <label className="field admin-pedidos-filtro">
        <span>Filtrar por estado del pedido</span>
        <select
          value={estado}
          onChange={(event) => {
            setEstado(event.currentTarget.value as EstadoPedido | "");
            setPagina(1);
            setPedidoAbierto(null);
          }}
        >
          <option value="">Todos los estados</option>
          {ESTADOS.map((opcion) => (
            <option key={opcion.value} value={opcion.value}>
              {opcion.label}
            </option>
          ))}
        </select>
      </label>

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
          <div className="admin-pedidos-tabla-wrap">
            <table className="admin-pedidos-tabla">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Fecha y hora</th>
                  <th>Productos</th>
                  <th>Total</th>
                  <th>Estado del pedido</th>
                  <th>Estado del pago</th>
                </tr>
              </thead>
              <tbody>
                {items.map((pedido: PedidoAdmin) => {
                  const cantidad = pedido.detalles_pedidos.reduce(
                    (total, detalle) => total + detalle.cantidad,
                    0,
                  );
                  const expandido = pedidoAbierto === pedido.id;
                  return (
                    <tr
                      key={pedido.id}
                      tabIndex={0}
                      aria-expanded={expandido}
                      aria-label={`Ver detalle del pedido ${codigoPedido(pedido.numero_pedido)}`}
                      className={expandido ? "is-expanded" : ""}
                      onClick={() => alternarDetalle(pedido.id)}
                      onKeyDown={(event) => abrirConTeclado(event, pedido.id)}
                    >
                      <td>
                        <strong>{codigoPedido(pedido.numero_pedido)}</strong>
                      </td>
                      <td>
                        {pedido.usuario_id === null && (
                          <span className="admin-pedidos-invitado">
                            Invitado
                          </span>
                        )}
                        <span className="admin-pedidos-cliente">
                          {pedido.usuario_id === null
                            ? (pedido.nombre_cliente ?? "Cliente invitado")
                            : (pedido.usuarios?.nombre_completo ??
                              pedido.nombre_cliente ??
                              "Cliente")}
                        </span>
                        <span className="admin-pedidos-correo">
                          {pedido.usuario_id === null
                            ? (pedido.correo_cliente ?? "Sin correo")
                            : (pedido.usuarios?.correo ??
                              pedido.correo_cliente ??
                              "Sin correo")}
                        </span>
                      </td>
                      <td>{fechaHora(pedido.fecha_creacion)}</td>
                      <td>{cantidad}</td>
                      <td>{currency.format(Number(pedido.total))}</td>
                      <td>
                        <span className="admin-pedidos-estado">
                          {pedido.estado.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => event.stopPropagation()}
                      >
                        <span className="block">
                          Pago: {pedido.estado_pago.replaceAll("_", " ")}
                        </span>
                        <select
                          aria-label={`Cambiar estado de pago del pedido ${codigoPedido(pedido.numero_pedido)}`}
                          value=""
                          disabled={actualizarPago.isPending}
                          onChange={(event) => {
                            const estadoPago = event.currentTarget.value as
                              "PENDIENTE" | "CANCELADO";
                            event.currentTarget.value = "";
                            if (!estadoPago) return;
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
                        >
                          <option value="">Cambiar pago…</option>
                          <option value="PENDIENTE">Pendiente</option>
                          <option value="CANCELADO">Cancelado</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {items.map(
            (pedido) =>
              pedidoAbierto === pedido.id && (
                <section
                  className="admin-pedido-detalle"
                  key={`detalle-${pedido.id}`}
                  aria-label={`Detalle del pedido ${codigoPedido(pedido.numero_pedido)}`}
                >
                  <header>
                    <div>
                      <span className="eyebrow">DETALLE DEL PEDIDO</span>
                      <h2>{codigoPedido(pedido.numero_pedido)}</h2>
                    </div>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setPedidoAbierto(null)}
                    >
                      Cerrar
                    </button>
                  </header>
                  <ul className="admin-pedido-detalle__productos">
                    {pedido.detalles_pedidos.map((detalle, index) => (
                      <li key={`${detalle.nombre_producto}-${index}`}>
                        <span>
                          {detalle.cantidad} × {detalle.nombre_producto}
                        </span>
                        <strong>
                          {currency.format(Number(detalle.subtotal))}
                        </strong>
                      </li>
                    ))}
                  </ul>
                  <div className="admin-pedido-direccion">
                    <strong>
                      Método de pago: {pedido.metodo_pago.replaceAll("_", " ")}
                    </strong>
                    <strong>Dirección de entrega</strong>
                    <span>{pedido.direccion_entrega}</span>
                    <span>
                      {pedido.municipio_entrega}, {pedido.departamento_entrega}
                    </span>
                    {pedido.referencias_entrega && (
                      <span>Referencia: {pedido.referencias_entrega}</span>
                    )}
                    <span>Teléfono: {pedido.telefono_entrega}</span>
                  </div>
                </section>
              ),
          )}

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
            mensaje={
              estado
                ? "No hay pedidos con ese estado."
                : "Los pedidos aparecerán aquí cuando se registren."
            }
          />
        )}
    </section>
  );
}
