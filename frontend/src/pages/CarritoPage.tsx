import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import { selectCartTotal, useCartStore } from "../store/cartStore";
import { useAuthStore } from "../store/authStore";
import "../features/productos/productos.css";

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

export function CarritoPage() {
  const items = useCartStore((state) => state.items);
  const total = useCartStore(selectCartTotal);
  const cambiarCantidad = useCartStore((state) => state.cambiarCantidad);
  const quitar = useCartStore((state) => state.quitar);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const navigate = useNavigate();

  const finalizar = () => {
    if (isAuthenticated) {
      navigate("/checkout");
      return;
    }
    navigate("/cuenta", { state: { from: { pathname: "/checkout" } } });
  };

  return (
    <section className="carrito-page content-width">
      <header className="page-heading">
        <span className="eyebrow">TU SELECCIÓN</span>
        <h1>
          Carrito<span className="heading-period">.</span>
        </h1>
        <p>Revisa tus productos antes de continuar con el pedido.</p>
      </header>

      {items.length === 0 ? (
        <div className="empty-state empty-state--compact">
          <span className="icon-tile">
            <Icon name="shoppingCart" size={22} />
          </span>
          <h2>Tu carrito está vacío</h2>
          <p>Explora el menú y agrega algo que te guste.</p>
          <Link to="/" className="button button--primary">
            Ver el menú <Icon name="arrow" size={18} />
          </Link>
        </div>
      ) : (
        <div className="carrito-layout">
          <div className="carrito-items">
            {items.map((item) => (
              <article className="carrito-item" key={item.productoId}>
                <div className="carrito-item__imagen">
                  {item.imagen ? (
                    <img src={item.imagen} alt="" />
                  ) : (
                    <img
                      src="/logo-liao.jpg"
                      alt=""
                      className="carrito-item__logo"
                    />
                  )}
                </div>
                <div className="carrito-item__info">
                  <h2>{item.nombre}</h2>
                  <span>{currency.format(item.precio)} c/u</span>
                  <strong>
                    {currency.format(item.precio * item.cantidad)}
                  </strong>
                </div>
                <div className="carrito-item__controles">
                  <button
                    type="button"
                    aria-label={`Quitar una unidad de ${item.nombre}`}
                    disabled={item.cantidad <= 1}
                    onClick={() =>
                      cambiarCantidad(item.productoId, item.cantidad - 1)
                    }
                  >
                    −
                  </button>
                  <span>{item.cantidad}</span>
                  <button
                    type="button"
                    aria-label={`Agregar una unidad de ${item.nombre}`}
                    disabled={
                      item.cantidad >= Math.min(item.stock, 50)
                    }
                    onClick={() =>
                      cambiarCantidad(item.productoId, item.cantidad + 1)
                    }
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="carrito-item__quitar"
                  onClick={() => quitar(item.productoId)}
                >
                  Quitar
                </button>
              </article>
            ))}
          </div>
          <aside className="carrito-resumen">
            <span className="eyebrow">RESUMEN</span>
            <div className="carrito-resumen__total">
              <span>Subtotal estimado</span>
              <strong>{currency.format(total)}</strong>
            </div>
            <p>
              El precio y la disponibilidad finales se validan al crear el
              pedido.
            </p>
            <Button type="button" fullWidth onClick={finalizar}>
              Hacer pedido <Icon name="arrow" size={18} />
            </Button>
            {!isAuthenticated && (
              <span className="carrito-resumen__nota">
                Inicia sesión para continuar; conservaremos tu carrito.
              </span>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
