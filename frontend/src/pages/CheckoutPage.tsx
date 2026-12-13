import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { createOrder, uploadOrderReceipt } from "../api/orders";
import { mensajeError } from "../api/errors";
import { Button } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import { SelectorComprobante } from "../features/orders/SelectorComprobante";
import { useAuthStore } from "../store/authStore";
import { useCartStore } from "../store/cartStore";
import type { CrearPedidoInput, PedidoResumen } from "../types/orders";
import { codigoPedido, guardarPedidoInvitado } from "../utils/pedidos";
import { useMutation } from "@tanstack/react-query";
import "../features/productos/productos.css";

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

export function CheckoutPage() {
  const usuario = useAuthStore((state) => state.usuario);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const cuentaActiva = isAuthenticated && Boolean(usuario);
  const items = useCartStore((state) => state.items);
  const total = useCartStore((state) => state.total);
  const vaciar = useCartStore((state) => state.vaciar);
  const [pedido, setPedido] = useState<PedidoResumen | null>(null);
  const [pedidoInvitado, setPedidoInvitado] = useState(false);
  const [errorSeguimiento, setErrorSeguimiento] = useState("");
  const [archivoBoleta, setArchivoBoleta] = useState<File | null>(null);
  const [boletaIntentada, setBoletaIntentada] = useState(false);
  const [boletaCargada, setBoletaCargada] = useState(false);
  const [boletaError, setBoletaError] = useState("");
  const [boletaPendiente, setBoletaPendiente] = useState<{
    pedidoId: string;
    archivo: File;
    tokenSeguimiento?: string;
  } | null>(null);
  const [metodoPago, setMetodoPago] = useState<"EFECTIVO" | "TRANSFERENCIA">(
    "EFECTIVO",
  );
  const subirBoleta = useMutation({
    mutationFn: ({
      pedidoId,
      archivo,
      tokenSeguimiento,
    }: {
      pedidoId: string;
      archivo: File;
      tokenSeguimiento?: string;
    }) => uploadOrderReceipt(pedidoId, archivo, tokenSeguimiento),
    onSuccess: () => {
      setBoletaCargada(true);
      setBoletaError("");
    },
    onError: (error) => setBoletaError(mensajeError(error)),
  });
  const crearPedido = useMutation({
    mutationFn: ({
      input,
    }: {
      input: CrearPedidoInput;
      comprobante: File | null;
    }) => createOrder(input),
    onSuccess: (resultado, variables) => {
      setPedido(resultado);
      setPedidoInvitado(!cuentaActiva);
      setErrorSeguimiento("");
      if (!cuentaActiva) {
        if (resultado.token_seguimiento) {
          try {
            guardarPedidoInvitado({
              numero_pedido: resultado.numero_pedido,
              token_seguimiento: resultado.token_seguimiento,
              fecha_guardado: new Date().toISOString(),
            });
          } catch {
            setErrorSeguimiento(
              "No se pudo guardar el seguimiento en este navegador. Conserva el enlace para consultarlo después.",
            );
          }
        } else {
          setErrorSeguimiento(
            "El pedido se creó, pero no recibimos el token de seguimiento. Conserva el número y contacta al restaurante.",
          );
        }
      }
      vaciar();
      if (variables.comprobante) {
        setBoletaIntentada(true);
        if (resultado.id) {
          const carga = {
            pedidoId: resultado.id,
            archivo: variables.comprobante,
            tokenSeguimiento: cuentaActiva
              ? undefined
              : resultado.token_seguimiento,
          };
          setBoletaPendiente(carga);
          subirBoleta.mutate(carga);
        } else {
          setBoletaError(
            "El pedido se creó, pero no recibimos su identificador para adjuntar la boleta. Conserva el comprobante y contacta al restaurante.",
          );
        }
      }
    },
  });

  const enviar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const input: CrearPedidoInput = {
      ...(cuentaActiva
        ? {}
        : {
            nombre_cliente: String(formData.get("nombre_cliente")).trim(),
            correo_cliente: String(formData.get("correo_cliente"))
              .trim()
              .toLowerCase(),
          }),
      direccion_entrega: String(formData.get("direccion")).trim(),
      telefono_entrega: String(formData.get("telefono")).trim(),
      referencias_entrega:
        String(formData.get("referencias") ?? "").trim() || undefined,
      metodo_pago: metodoPago,
      items: items.map((item) => ({
        producto_id: item.productoId,
        cantidad: item.cantidad,
      })),
    };
    crearPedido.mutate({
      input,
      comprobante: metodoPago === "TRANSFERENCIA" ? archivoBoleta : null,
    });
  };

  if (pedido) {
    const seguimientoParams = pedido.token_seguimiento
      ? new URLSearchParams({
          numero: pedido.numero_pedido,
          token: pedido.token_seguimiento,
        })
      : null;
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
          {boletaIntentada && (
            <div className="mx-auto mt-4 max-w-lg text-left" role="status">
              {subirBoleta.isPending && (
                <p className="text-sm text-slate-600">Enviando comprobante…</p>
              )}
              {boletaCargada && (
                <p className="text-sm font-medium text-green-700">
                  Comprobante cargado correctamente.
                </p>
              )}
              {boletaError && (
                <div className="space-y-2">
                  <p className="text-sm text-red-700" role="alert">
                    El pedido sí se creó. {boletaError}
                  </p>
                  {boletaPendiente && (
                    <button
                      type="button"
                      className="button button--secondary"
                      disabled={subirBoleta.isPending}
                      onClick={() => subirBoleta.mutate(boletaPendiente)}
                    >
                      Reintentar carga de boleta
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
          {pedidoInvitado ? (
            <>
              <p>
                Guarda tu número y el enlace de seguimiento para consultar el
                pedido después.
              </p>
              {errorSeguimiento && (
                <p className="form-alert form-alert--error" role="alert">
                  {errorSeguimiento}
                </p>
              )}
              {seguimientoParams && (
                <Link
                  className="button button--primary"
                  to={`/seguimiento?${seguimientoParams.toString()}`}
                >
                  Consultar seguimiento <Icon name="arrow" size={18} />
                </Link>
              )}
            </>
          ) : (
            <Link className="button button--primary" to="/pedidos">
              Ver mis pedidos <Icon name="arrow" size={18} />
            </Link>
          )}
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
        {!cuentaActiva && (
          <p>
            ¿Ya tienes cuenta?{" "}
            <Link
              to="/cuenta"
              state={{ from: { pathname: "/checkout" } }}
              className="text-link"
            >
              Inicia sesión
            </Link>
            . Volverás aquí con tu carrito.
          </p>
        )}
      </header>

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={enviar}>
          <div className="producto-form__grid">
            {cuentaActiva ? (
              <>
                <label className="field">
                  <span>Nombre</span>
                  <input value={usuario?.nombre_completo ?? ""} readOnly />
                </label>
                <label className="field">
                  <span>Correo electrónico</span>
                  <input value={usuario?.correo ?? ""} readOnly />
                </label>
              </>
            ) : (
              <>
                <label className="field">
                  <span>Nombre completo</span>
                  <input
                    name="nombre_cliente"
                    required
                    minLength={2}
                    maxLength={160}
                    autoComplete="name"
                  />
                </label>
                <label className="field">
                  <span>Correo electrónico</span>
                  <input
                    name="correo_cliente"
                    required
                    type="email"
                    maxLength={255}
                    autoComplete="email"
                  />
                </label>
              </>
            )}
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
                onChange={(event) => {
                  const metodo = event.currentTarget.value as
                    "EFECTIVO" | "TRANSFERENCIA";
                  setMetodoPago(metodo);
                  if (metodo !== "TRANSFERENCIA") setArchivoBoleta(null);
                }}
              >
                <option value="EFECTIVO">Efectivo</option>
                <option value="TRANSFERENCIA">Transferencia</option>
              </select>
            </label>
          </div>
          {metodoPago === "TRANSFERENCIA" && (
            <SelectorComprobante
              onChange={setArchivoBoleta}
              disabled={crearPedido.isPending}
            />
          )}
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
                <strong>{currency.format(item.precio * item.cantidad)}</strong>
              </li>
            ))}
          </ul>
          <div className="carrito-resumen__total">
            <span>Subtotal estimado</span>
            <strong>{currency.format(total)}</strong>
          </div>
          <p>
            El servidor valida disponibilidad y calcula el total definitivo.
          </p>
        </aside>
      </div>
    </section>
  );
}
