import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { createOrder } from "../api/orders";
import { mensajeError } from "../api/errors";
import { Button } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import { useCartStore } from "../store/cartStore";
import type { PedidoResumen } from "../types/orders";
import { codigoPedido } from "../utils/pedidos";
import { useMutation } from "@tanstack/react-query";
import "../features/productos/productos.css";

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

export function CheckoutPage() {
  const items = useCartStore((state) => state.items);
  const total = useCartStore((state) => state.total);
  const vaciar = useCartStore((state) => state.vaciar);
  const [pedido, setPedido] = useState<PedidoResumen | null>(null);
  const [metodoPago, setMetodoPago] = useState<
    "EFECTIVO" | "TRANSFERENCIA"
  >("EFECTIVO");
  const crearPedido = useMutation({
    mutationFn: createOrder,
    onSuccess: (resultado) => {
      setPedido(resultado);
      vaciar();
    },
  });

  const enviar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    crearPedido.mutate({
      departamento_entrega: String(formData.get("departamento")),
      municipio_entrega: String(formData.get("municipio")),
      direccion_entrega: String(formData.get("direccion")),
      telefono_entrega: String(formData.get("telefono")),
      referencias_entrega: String(formData.get("referencias") ?? "").trim() || undefined,
      metodo_pago: metodoPago,
      items: items.map((item) => ({
        producto_id: item.productoId,
        cantidad: item.cantidad,
      })),
    });
  };

  if (pedido) {
    return (
      <section className="checkout-page content-width">
        <div className="checkout-confirmacion">
          <span className="icon-tile">
            <Icon name="check" size={24} />
          </span>
          <span className="eyebrow">PEDIDO RECIBIDO</span>
          <h1>Gracias por tu pedido.</h1>
          <p>
            Tu número de pedido es{" "}
            <strong>{codigoPedido(pedido.numero_pedido)}</strong>.
          </p>
          <p>Total confirmado: {currency.format(Number(pedido.total))}</p>
          <Link className="button button--primary" to="/pedidos">
            Ver mis pedidos <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="checkout-page content-width">
        <div className="empty-state empty-state--compact">
          <h1>No hay productos para finalizar.</h1>
          <Link className="button button--primary" to="/">
            Volver al menú
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="checkout-page content-width">
      <header className="page-heading">
        <span className="eyebrow">ÚLTIMO PASO</span>
        <h1>
          Finalizar pedido<span className="heading-period">.</span>
        </h1>
        <p>Completa los datos de entrega para confirmar tu pedido.</p>
      </header>

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={enviar}>
          <div className="producto-form__grid">
            <label className="field">
              <span>Departamento</span>
              <input name="departamento" required maxLength={100} />
            </label>
            <label className="field">
              <span>Municipio</span>
              <input name="municipio" required maxLength={120} />
            </label>
            <label className="field checkout-form__full">
              <span>Dirección completa</span>
              <textarea name="direccion" required rows={3} />
            </label>
            <label className="field">
              <span>Teléfono de contacto</span>
              <input
                name="telefono"
                required
                type="tel"
                minLength={8}
                maxLength={30}
              />
            </label>
            <label className="field">
              <span>Referencias adicionales (opcional)</span>
              <input name="referencias" maxLength={255} />
            </label>
            <label className="field">
              <span>Método de pago</span>
              <select
                value={metodoPago}
                onChange={(event) =>
                  setMetodoPago(
                    event.currentTarget.value as
                      | "EFECTIVO"
                      | "TRANSFERENCIA",
                  )
                }
              >
                <option value="EFECTIVO">Efectivo</option>
                <option value="TRANSFERENCIA">Transferencia</option>
              </select>
            </label>
          </div>
          {crearPedido.isError && (
            <p className="form-alert form-alert--error" role="alert">
              {mensajeError(crearPedido.error)}
            </p>
          )}
          <Button type="submit" disabled={crearPedido.isPending}>
            {crearPedido.isPending ? "Enviando pedido…" : "Confirmar pedido"}
          </Button>
        </form>

        <aside className="carrito-resumen checkout-resumen">
          <span className="eyebrow">RESUMEN DEL PEDIDO</span>
          <ul>
            {items.map((item) => (
              <li key={item.productoId}>
                <span>
                  {item.cantidad} × {item.nombre}
                </span>
                <strong>
                  {currency.format(item.precio * item.cantidad)}
                </strong>
              </li>
            ))}
          </ul>
          <div className="carrito-resumen__total">
            <span>Subtotal estimado</span>
            <strong>{currency.format(total)}</strong>
          </div>
          <p>El servidor valida disponibilidad y calcula el total definitivo.</p>
        </aside>
      </div>
    </section>
  );
}
