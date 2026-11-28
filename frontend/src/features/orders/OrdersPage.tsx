import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getMyOrders } from "../../api/orders";
import { Icon } from "../../components/ui/Icon";
import { useAuthStore } from "../../store/authStore";

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

export function OrdersPage() {
  const token = useAuthStore((state) => state.token);
  const query = useQuery({
    queryKey: ["my-orders"],
    queryFn: () => getMyOrders(token!),
    enabled: Boolean(token),
  });

  if (!token) {
    return (
      <section className="orders-page content-width">
        <div className="empty-state">
          <span className="icon-tile">
            <Icon name="lock" size={22} />
          </span>
          <span className="eyebrow">MIS PEDIDOS</span>
          <h1>Inicia sesión para ver tu historial.</h1>
          <p>Tus pedidos aparecerán aquí cuando accedas con tu cuenta.</p>
          <Link to="/cuenta" className="button button--primary">
            Ir a mi cuenta <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="orders-page content-width">
      <div className="page-heading">
        <span className="eyebrow">TU HISTORIAL</span>
        <h1>
          Mis pedidos<span className="heading-period">.</span>
        </h1>
        <p>Consulta el estado y los detalles de tus pedidos recientes.</p>
      </div>

      {query.isPending && (
        <div className="loading-state">
          <Icon name="loader" className="spin" /> Cargando tus pedidos…
        </div>
      )}
      {query.isError && (
        <div className="form-alert form-alert--error" role="alert">
          No fue posible cargar el historial. Verifica tu sesión e intenta de
          nuevo.
          <button className="text-button" onClick={() => void query.refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {query.isSuccess && query.data.length === 0 && (
        <div className="empty-state empty-state--compact">
          <span className="icon-tile">
            <Icon name="receipt" />
          </span>
          <h2>Aún no hay pedidos</h2>
          <p>
            Cuando realices un pedido, podrás consultar su estado desde esta
            página.
          </p>
          <Link className="text-link" to="/">
            Volver al inicio <Icon name="arrow" size={17} />
          </Link>
        </div>
      )}
      {query.data && query.data.length > 0 && (
        <div className="orders-list">
          {query.data.map((order) => (
            <article
              className="order-card"
              key={order.id ?? order.numero_pedido}
            >
              <div className="order-card__head">
                <div>
                  <span className="eyebrow">NÚMERO DE PEDIDO</span>
                  <h2>{order.numero_pedido}</h2>
                </div>
                <span className="status-pill">
                  {order.estado.replaceAll("_", " ")}
                </span>
              </div>
              <p className="order-card__date">
                {new Intl.DateTimeFormat("es-GT", {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(order.fecha_creacion))}
              </p>
              <ul className="tracking-items">
                {order.detalles_pedidos.map((item, index) => (
                  <li key={`${item.codigo_producto}-${index}`}>
                    <span>
                      {item.cantidad} × {item.nombre_producto}
                    </span>
                    <span>{currency.format(Number(item.subtotal))}</span>
                  </li>
                ))}
              </ul>
              <div className="order-card__foot">
                <span>Pago · {order.estado_pago.replaceAll("_", " ")}</span>
                <strong>{currency.format(Number(order.total))}</strong>
              </div>
              <Link
                className="order-card__track"
                to={`/?pedido=${encodeURIComponent(order.numero_pedido)}#seguimiento`}
              >
                Seguir pedido <Icon name="arrow" size={16} />
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
