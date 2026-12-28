import type {
  EstadoPedido,
  PedidoAdmin,
} from "../../types/orders";
import { codigoPedido, fechaHora } from "../../utils/pedidos";

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

const ESTADOS_OPERATIVOS = [
  { value: "PENDIENTE", label: "Pendiente" },
  { value: "PREPARANDO", label: "Preparado" },
  { value: "EN_CAMINO", label: "En camino" },
  { value: "ENTREGADO", label: "Entregado" },
] as const;

type EstadoOperativo = (typeof ESTADOS_OPERATIVOS)[number]["value"];
type EstadoPagoEditable = "PENDIENTE" | "CANCELADO";

interface AdminPedidoCardProps {
  pedido: PedidoAdmin;
  expandido: boolean;
  deshabilitado: boolean;
  onAlternarDetalle: () => void;
  onCambiarEstado: (estado: EstadoOperativo) => void;
  onCambiarPago: (estado: EstadoPagoEditable) => void;
}

function estadoOperativoActual(estado: EstadoPedido): EstadoOperativo | null {
  switch (estado) {
    case "PENDIENTE":
    case "CONFIRMADO":
      return "PENDIENTE";
    case "PREPARANDO":
    case "LISTO":
      return "PREPARANDO";
    case "EN_CAMINO":
    case "ENTREGADO":
      return estado;
    case "CANCELADO":
      return null;
  }
}

export function AdminPedidoCard({
  pedido,
  expandido,
  deshabilitado,
  onAlternarDetalle,
  onCambiarEstado,
  onCambiarPago,
}: AdminPedidoCardProps) {
  const cliente =
    pedido.usuario_id === null
      ? (pedido.nombre_cliente ?? "Cliente invitado")
      : (pedido.usuarios?.nombre_completo ?? pedido.nombre_cliente ?? "Cliente");
  const estadoActual = estadoOperativoActual(pedido.estado);

  return (
    <article className="admin-pedido-card">
      <header className="admin-pedido-card__encabezado">
        <div>
          <h2>{cliente}</h2>
          <time dateTime={pedido.fecha_creacion}>
            {fechaHora(pedido.fecha_creacion)}
          </time>
        </div>
        <span className="admin-pedido-card__codigo">
          {codigoPedido(pedido.numero_pedido)}
        </span>
      </header>

      <ul className="admin-pedido-card__productos" aria-label="Productos">
        {pedido.detalles_pedidos.map((detalle, index) => (
          <li key={`${detalle.nombre_producto}-${index}`}>
            <span>
              {detalle.cantidad} × {detalle.nombre_producto}
            </span>
            <strong>{currency.format(Number(detalle.subtotal))}</strong>
          </li>
        ))}
      </ul>

      <div className="admin-pedido-card__resumen">
        <span>
          <small>Método de pago</small>
          <strong>{pedido.metodo_pago.replaceAll("_", " ")}</strong>
        </span>
        <span>
          <small>Total</small>
          <strong>{currency.format(Number(pedido.total))}</strong>
        </span>
      </div>

      <div className="admin-pedido-card__estado">
        <div className="admin-pedido-card__estado-titulo">
          <strong>Estado del pedido</strong>
          {pedido.estado === "CANCELADO" && (
            <span className="admin-pedido-card__cancelado">Cancelado</span>
          )}
        </div>
        <div
          className="admin-pedido-card__pasos"
          role="group"
          aria-label={`Cambiar estado del pedido ${codigoPedido(pedido.numero_pedido)}`}
        >
          {ESTADOS_OPERATIVOS.map((opcion) => {
            const actual = opcion.value === estadoActual;
            return (
              <button
                key={opcion.value}
                type="button"
                className={actual ? "is-current" : ""}
                aria-pressed={actual}
                disabled={deshabilitado || actual}
                onClick={() => onCambiarEstado(opcion.value)}
              >
                {opcion.label}
              </button>
            );
          })}
        </div>
      </div>

      <footer className="admin-pedido-card__acciones">
        <span>
          Pago: {pedido.estado_pago.replaceAll("_", " ")}
        </span>
        <label>
          <span className="sr-only">
            Cambiar estado de pago del pedido{" "}
            {codigoPedido(pedido.numero_pedido)}
          </span>
          <select
            aria-label={`Cambiar estado de pago del pedido ${codigoPedido(pedido.numero_pedido)}`}
            value=""
            disabled={deshabilitado}
            onChange={(event) => {
              const estadoPago = event.currentTarget.value as
                | EstadoPagoEditable
                | "";
              event.currentTarget.value = "";
              if (estadoPago) onCambiarPago(estadoPago);
            }}
          >
            <option value="">Cambiar pago…</option>
            <option value="PENDIENTE">Pendiente</option>
            <option value="CANCELADO">Cancelado</option>
          </select>
        </label>
        <button
          type="button"
          className="text-button"
          aria-expanded={expandido}
          onClick={onAlternarDetalle}
        >
          {expandido ? "Ocultar dirección" : "Ver dirección"}
        </button>
      </footer>

      {expandido && (
        <div className="admin-pedido-card__direccion">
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
      )}
    </article>
  );
}
