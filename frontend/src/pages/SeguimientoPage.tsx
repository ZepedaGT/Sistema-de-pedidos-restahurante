import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Link, useSearchParams } from "react-router-dom";
import { mensajeError } from "../api/errors";
import { trackOrder } from "../api/orders";
import { EstadoVacio } from "../components/ui/EstadoVacio";
import type { PedidoInvitadoGuardado } from "../types/orders";
import { codigoPedido, fechaHora, obtenerPedidosInvitado } from "../utils/pedidos";

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

function enlaceSeguimiento(pedido: PedidoInvitadoGuardado) {
  const params = new URLSearchParams({
    numero: pedido.numero_pedido,
    token: pedido.token_seguimiento,
  });
  return `/seguimiento?${params.toString()}`;
}

function leerSeguimientosGuardados() {
  try {
    return {
      pedidosGuardados: obtenerPedidosInvitado(),
      errorAlmacenamiento: "",
    };
  } catch {
    return {
      pedidosGuardados: [],
      errorAlmacenamiento:
        "No se pudo leer el historial de seguimiento guardado en este navegador.",
    };
  }
}

export function SeguimientoPage() {
  const [searchParams] = useSearchParams();
  const numero = searchParams.get("numero")?.trim() ?? "";
  const token = searchParams.get("token")?.trim() ?? "";
  const tieneConsulta = Boolean(numero && token);
  const [historialGuardado] = useState(leerSeguimientosGuardados);
  const { pedidosGuardados, errorAlmacenamiento } = historialGuardado;

  const seguimiento = useQuery({
    queryKey: ["seguimiento-pedido", numero, token],
    queryFn: () => trackOrder({ numero, token }),
    enabled: tieneConsulta,
  });

  const noEncontrado =
    seguimiento.isError &&
    isAxiosError(seguimiento.error) &&
    seguimiento.error.response?.status === 404;

  return (
    <section className="orders-page content-width">
      <header className="page-heading">
        <span className="eyebrow">SEGUIMIENTO</span>
        <h1>
          Tu pedido<span className="heading-period">.</span>
        </h1>
        <p>Consulta el estado y los productos de tu pedido.</p>
      </header>

      {seguimiento.isPending && tieneConsulta && (
        <div className="loading-state">Consultando pedido…</div>
      )}

      {seguimiento.isError && noEncontrado && (
        <EstadoVacio
          titulo="No se encontró el pedido"
          mensaje="Verifica el número y el enlace de seguimiento e inténtalo de nuevo."
        />
      )}

      {seguimiento.isError && !noEncontrado && (
        <p className="form-alert form-alert--error" role="alert">
          {mensajeError(seguimiento.error)}
          <button
            type="button"
            className="text-button"
            onClick={() => void seguimiento.refetch()}
          >
            Reintentar
          </button>
        </p>
      )}

      {seguimiento.data && (
        <article className="order-card">
          <div className="order-card__head">
            <div>
              <span className="eyebrow">NÚMERO DE PEDIDO</span>
              <h2>{codigoPedido(seguimiento.data.numero_pedido)}</h2>
            </div>
            <span className="status-pill">
              {seguimiento.data.estado.replaceAll("_", " ")}
            </span>
          </div>
          <p className="order-card__date">
            {fechaHora(seguimiento.data.fecha_creacion)}
          </p>
          <ul className="tracking-items">
            {seguimiento.data.detalles_pedidos.map((detalle, index) => (
              <li key={`${detalle.codigo_producto}-${index}`}>
                <span>
                  {detalle.cantidad} × {detalle.nombre_producto}
                </span>
                <span>{currency.format(Number(detalle.subtotal))}</span>
              </li>
            ))}
          </ul>
          <div className="order-card__foot">
            <span>Pago · {seguimiento.data.estado_pago.replaceAll("_", " ")}</span>
            <strong>{currency.format(Number(seguimiento.data.total))}</strong>
          </div>
        </article>
      )}

      {errorAlmacenamiento && (
        <p className="form-alert form-alert--error" role="alert">
          {errorAlmacenamiento}
        </p>
      )}

      {!tieneConsulta && pedidosGuardados.length > 0 && (
        <div className="orders-list">
          {pedidosGuardados.map((pedido) => (
            <article
              className="order-card order-card--saved"
              key={`${pedido.numero_pedido}-${pedido.token_seguimiento}`}
            >
              <div>
                <span className="eyebrow">PEDIDO GUARDADO</span>
                <h2>{codigoPedido(pedido.numero_pedido)}</h2>
                <p className="order-card__date">
                  Guardado {fechaHora(pedido.fecha_guardado)}
                </p>
              </div>
              <Link
                className="button button--secondary"
                to={enlaceSeguimiento(pedido)}
              >
                Consultar pedido
              </Link>
            </article>
          ))}
        </div>
      )}

      {!tieneConsulta && pedidosGuardados.length === 0 && (
        <EstadoVacio
          titulo="No hay seguimientos guardados"
          mensaje="Abre el enlace que recibiste al confirmar tu pedido para consultar su estado."
          accion={
            <Link className="button button--secondary" to="/">
              Volver al catálogo
            </Link>
          }
        />
      )}
    </section>
  );
}
