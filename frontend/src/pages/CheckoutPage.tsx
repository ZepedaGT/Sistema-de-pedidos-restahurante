import { useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  eliminarDireccion,
  guardarDireccion,
  listarDirecciones,
} from "../api/direcciones";
import { createOrder, uploadOrderReceipt } from "../api/orders";
import { erroresPorCampo, mensajeError } from "../api/errors";
import { Button } from "../components/ui/Button";
import { Icon } from "../components/ui/Icon";
import { SelectorComprobante } from "../features/orders/SelectorComprobante";
import { useAuthStore } from "../store/authStore";
import { selectCartTotal, useCartStore } from "../store/cartStore";
import type { DireccionGuardada } from "../types/direcciones";
import type { CrearPedidoInput, PedidoResumen } from "../types/orders";
import { codigoPedido, guardarPedidoInvitado } from "../utils/pedidos";
import "../features/productos/productos.css";
import { checkoutSchema, type CheckoutValues } from "../features/orders/schemas";

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

export function CheckoutPage() {
  const checkoutForm = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      nombre_cliente: "",
      correo_cliente: "",
      direccion_entrega: "",
      telefono_entrega: "",
      referencias_entrega: "",
      metodo_pago: "EFECTIVO",
    },
  });
  const usuario = useAuthStore((state) => state.usuario);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const cuentaActiva = isAuthenticated && Boolean(usuario);
  const items = useCartStore((state) => state.items);
  const total = useCartStore(selectCartTotal);
  const vaciar = useCartStore((state) => state.vaciar);
  const queryClient = useQueryClient();
  const formularioRef = useRef<HTMLFormElement>(null);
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
  const [direccionSeleccionadaId, setDireccionSeleccionadaId] = useState("");
  const [direccionPendienteEliminar, setDireccionPendienteEliminar] =
    useState<DireccionGuardada | null>(null);
  const [mostrarFormularioDireccion, setMostrarFormularioDireccion] =
    useState(false);
  const [mostrarPago, setMostrarPago] = useState(false);
  const [direccionNueva, setDireccionNueva] = useState({
    direccion_completa: "",
    referencias_adicionales: "",
    telefono_contacto: "",
  });
  const direccionesQuery = useQuery({
    queryKey: ["mis-direcciones", usuario?.id],
    queryFn: listarDirecciones,
    enabled: cuentaActiva,
  });
  const direccionSeleccionada =
    direccionesQuery.data?.find(
      (direccion) => direccion.id === direccionSeleccionadaId,
    ) ?? (direccionSeleccionadaId ? undefined : direccionesQuery.data?.[0]);
  const guardarDireccionMutation = useMutation({
    mutationFn: guardarDireccion,
    onSuccess: async (direccion) => {
      setDireccionSeleccionadaId(direccion.id);
      setMostrarFormularioDireccion(false);
      setMostrarPago(false);
      setDireccionNueva({
        direccion_completa: "",
        referencias_adicionales: "",
        telefono_contacto: "",
      });
      await queryClient.invalidateQueries({
        queryKey: ["mis-direcciones", usuario?.id],
      });
    },
  });
  const eliminarDireccionMutation = useMutation({
    mutationFn: eliminarDireccion,
    onSuccess: async (_resultado, direccionId) => {
      setDireccionPendienteEliminar(null);
      if (direccionSeleccionadaId === direccionId) {
        setDireccionSeleccionadaId("");
        setMostrarPago(false);
      }
      await queryClient.invalidateQueries({
        queryKey: ["mis-direcciones", usuario?.id],
      });
    },
  });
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
    meta: { manejaError: true },
    onError: (error) => {
      for (const [campo, mensaje] of Object.entries(erroresPorCampo(error))) {
        if (
          campo === "nombre_cliente" ||
          campo === "correo_cliente" ||
          campo === "direccion_entrega" ||
          campo === "telefono_entrega" ||
          campo === "referencias_entrega"
        ) {
          checkoutForm.setError(campo, { message: mensaje });
        }
      }
    },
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

  const enviar = (values: CheckoutValues) => {
    const datosEntrega = cuentaActiva
      ? { direccion_id: direccionSeleccionada?.id }
      : {
          direccion_entrega: values.direccion_entrega?.trim(),
          telefono_entrega: values.telefono_entrega?.trim(),
          referencias_entrega: values.referencias_entrega?.trim() || undefined,
        };
    const input: CrearPedidoInput = {
      ...(cuentaActiva
        ? {}
        : {
            nombre_cliente: values.nombre_cliente?.trim(),
            correo_cliente: values.correo_cliente?.trim().toLowerCase(),
          }),
      ...datosEntrega,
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

  const continuarAlPago = () => {
    if (cuentaActiva && !direccionSeleccionada) return;
    if (!cuentaActiva && !formularioRef.current?.reportValidity()) return;
    setMostrarPago(true);
  };

  const guardarDireccionNueva = () => {
    guardarDireccionMutation.mutate({
      direccion_completa: direccionNueva.direccion_completa.trim(),
      referencias_adicionales:
        direccionNueva.referencias_adicionales.trim() || undefined,
      telefono_contacto: direccionNueva.telefono_contacto.trim(),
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
        <form
          ref={formularioRef}
          className="checkout-form"
          onSubmit={checkoutForm.handleSubmit(enviar)}
        >
          <div className="producto-form__grid">
            {cuentaActiva ? (
              <section className="checkout-form__full space-y-4">
                <div>
                  <span className="eyebrow">DIRECCIÓN DE ENTREGA</span>
                  <h2 className="mt-1 text-lg font-bold">
                    Elige una dirección guardada
                  </h2>
                </div>
                {direccionesQuery.isPending && (
                  <p className="text-sm text-slate-600">
                    Cargando tus direcciones…
                  </p>
                )}
                {direccionesQuery.isError && (
                  <div className="form-alert form-alert--error" role="alert">
                    {mensajeError(direccionesQuery.error)}
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => void direccionesQuery.refetch()}
                    >
                      Reintentar
                    </button>
                  </div>
                )}
                {direccionesQuery.data?.map((direccion) => (
                  <article
                    key={direccion.id}
                    className={`rounded-2xl border p-4 ${
                      direccionSeleccionada?.id === direccion.id
                        ? "border-[var(--color-red)] bg-red-50/50"
                        : "border-[var(--color-border)] bg-white"
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="radio"
                        name="direccion_guardada"
                        value={direccion.id}
                        checked={direccionSeleccionada?.id === direccion.id}
                        onChange={() => {
                          setDireccionSeleccionadaId(direccion.id);
                          setMostrarPago(false);
                        }}
                      />
                      <span className="grid gap-1 text-sm">
                        <strong>
                          {direccion.nombre_referencia || "Dirección"}
                        </strong>
                        <span>{direccion.direccion_completa}</span>
                        <span className="text-slate-600">
                          {direccion.telefono_contacto}
                        </span>
                        {direccion.referencias_adicionales && (
                          <span className="text-slate-600">
                            Ref.: {direccion.referencias_adicionales}
                          </span>
                        )}
                      </span>
                    </label>
                    <button
                      type="button"
                      className="text-button mt-2"
                      disabled={eliminarDireccionMutation.isPending}
                      onClick={() => {
                        eliminarDireccionMutation.reset();
                        setDireccionPendienteEliminar(direccion);
                      }}
                    >
                      Eliminar dirección
                    </button>
                  </article>
                ))}
                {direccionesQuery.data &&
                  direccionesQuery.data.length < 3 &&
                  !mostrarFormularioDireccion && (
                    <button
                      type="button"
                      className="button button--secondary"
                      onClick={() => setMostrarFormularioDireccion(true)}
                    >
                      Agregar dirección
                    </button>
                  )}
                {direccionesQuery.data &&
                  direccionesQuery.data.length >= 3 &&
                  !mostrarFormularioDireccion && (
                    <p className="text-sm text-slate-600">
                      Ya guardaste el máximo de 3 direcciones. Elimina una para
                      agregar otra.
                    </p>
                  )}
                {(mostrarFormularioDireccion ||
                  direccionesQuery.data?.length === 0) && (
                  <div className="grid gap-3 rounded-2xl border border-slate-200 p-4 sm:grid-cols-2">
                    <h3 className="font-bold sm:col-span-2">
                      {direccionesQuery.data?.length
                        ? "Nueva dirección"
                        : "Guarda tu primera dirección"}
                    </h3>
                    <label className="field">
                      <span>Teléfono de contacto</span>
                      <input
                        type="tel"
                        minLength={8}
                        maxLength={30}
                        value={direccionNueva.telefono_contacto}
                        onChange={(event) => {
                          const value = event.currentTarget.value;
                          setDireccionNueva((actual) => ({
                            ...actual,
                            telefono_contacto: value,
                          }));
                        }}
                      />
                    </label>
                    <label className="field sm:col-span-2">
                      <span>Dirección completa</span>
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={direccionNueva.direccion_completa}
                        onChange={(event) => {
                          const value = event.currentTarget.value;
                          setDireccionNueva((actual) => ({
                            ...actual,
                            direccion_completa: value,
                          }));
                        }}
                      />
                    </label>
                    <label className="field sm:col-span-2">
                      <span>Referencias adicionales (opcional)</span>
                      <input
                        maxLength={255}
                        value={direccionNueva.referencias_adicionales}
                        onChange={(event) => {
                          const value = event.currentTarget.value;
                          setDireccionNueva((actual) => ({
                            ...actual,
                            referencias_adicionales: value,
                          }));
                        }}
                      />
                    </label>
                    {guardarDireccionMutation.isError && (
                      <p
                        className="form-alert form-alert--error sm:col-span-2"
                        role="alert"
                      >
                        {mensajeError(guardarDireccionMutation.error)}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 sm:col-span-2">
                      <Button
                        type="button"
                        disabled={guardarDireccionMutation.isPending}
                        onClick={guardarDireccionNueva}
                      >
                        {guardarDireccionMutation.isPending
                          ? "Guardando…"
                          : "Guardar dirección"}
                      </Button>
                      {direccionesQuery.data?.length ? (
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={guardarDireccionMutation.isPending}
                          onClick={() => setMostrarFormularioDireccion(false)}
                        >
                          Cancelar
                        </Button>
                      ) : null}
                    </div>
                  </div>
                )}
                {eliminarDireccionMutation.isError &&
                  !direccionPendienteEliminar && (
                    <p className="form-alert form-alert--error" role="alert">
                      {mensajeError(eliminarDireccionMutation.error)}
                    </p>
                  )}
              </section>
            ) : (
              <>
                <label className="field">
                  <span>Nombre completo</span>
                  <input
                    {...checkoutForm.register("nombre_cliente")}
                    autoComplete="name"
                    aria-invalid={Boolean(checkoutForm.formState.errors.nombre_cliente)}
                    aria-describedby="nombre_cliente-error"
                  />
                  {checkoutForm.formState.errors.nombre_cliente && (
                    <small id="nombre_cliente-error" role="alert">
                      {checkoutForm.formState.errors.nombre_cliente.message}
                    </small>
                  )}
                </label>
                <label className="field">
                  <span>Correo electrónico</span>
                  <input
                    {...checkoutForm.register("correo_cliente")}
                    type="email"
                    autoComplete="email"
                    aria-invalid={Boolean(checkoutForm.formState.errors.correo_cliente)}
                    aria-describedby="correo_cliente-error"
                  />
                  {checkoutForm.formState.errors.correo_cliente && (
                    <small id="correo_cliente-error" role="alert">
                      {checkoutForm.formState.errors.correo_cliente.message}
                    </small>
                  )}
                </label>
                <label className="field checkout-form__full">
                  <span>Dirección completa</span>
                  <textarea
                    {...checkoutForm.register("direccion_entrega")}
                    rows={3}
                    aria-invalid={Boolean(checkoutForm.formState.errors.direccion_entrega)}
                    aria-describedby="direccion_entrega-error"
                  />
                  {checkoutForm.formState.errors.direccion_entrega && (
                    <small id="direccion_entrega-error" role="alert">
                      {checkoutForm.formState.errors.direccion_entrega.message}
                    </small>
                  )}
                </label>
                <label className="field">
                  <span>Teléfono de contacto</span>
                  <input
                    {...checkoutForm.register("telefono_entrega")}
                    type="tel"
                    aria-invalid={Boolean(checkoutForm.formState.errors.telefono_entrega)}
                    aria-describedby="telefono_entrega-error"
                  />
                  {checkoutForm.formState.errors.telefono_entrega && (
                    <small id="telefono_entrega-error" role="alert">
                      {checkoutForm.formState.errors.telefono_entrega.message}
                    </small>
                  )}
                </label>
                <label className="field">
                  <span>Referencias adicionales (opcional)</span>
                  <input {...checkoutForm.register("referencias_entrega")} />
                </label>
              </>
            )}
          </div>
          {!mostrarPago ? (
            <Button
              type="button"
              disabled={
                (cuentaActiva && !direccionSeleccionada) ||
                direccionesQuery.isLoading
              }
              onClick={continuarAlPago}
            >
              Continuar al método de pago
            </Button>
          ) : (
            <section className="mt-5 grid gap-4">
              <h2 className="text-lg font-bold">Método de pago</h2>
              <label className="field">
                <span>Selecciona cómo deseas pagar</span>
                <select
                  value={metodoPago}
                  onChange={(event) => {
                    const metodo = event.currentTarget.value as
                      "EFECTIVO" | "TRANSFERENCIA";
                    setMetodoPago(metodo);
                    checkoutForm.setValue("metodo_pago", metodo);
                    if (metodo !== "TRANSFERENCIA") setArchivoBoleta(null);
                  }}
                >
                  <option value="EFECTIVO">Efectivo</option>
                  <option value="TRANSFERENCIA">Transferencia</option>
                </select>
              </label>
              {metodoPago === "TRANSFERENCIA" && (
                <SelectorComprobante
                  onChange={setArchivoBoleta}
                  disabled={crearPedido.isPending}
                />
              )}
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setMostrarPago(false)}
                >
                  Cambiar dirección
                </Button>
                <Button type="submit" disabled={crearPedido.isPending}>
                  {crearPedido.isPending
                    ? "Enviando pedido…"
                    : "Confirmar pedido"}
                </Button>
              </div>
            </section>
          )}
          {crearPedido.isError && (
            <p className="form-alert form-alert--error" role="alert">
              {mensajeError(crearPedido.error)}
            </p>
          )}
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
      {direccionPendienteEliminar &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget &&
                !eliminarDireccionMutation.isPending
              ) {
                setDireccionPendienteEliminar(null);
              }
            }}
          >
            <section
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="eliminar-direccion-titulo"
              aria-describedby="eliminar-direccion-descripcion"
              className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
            >
              <span className="eyebrow">MIS DIRECCIONES</span>
              <h2
                id="eliminar-direccion-titulo"
                className="mt-1 text-xl font-extrabold text-slate-900"
              >
                Eliminar dirección
              </h2>
              <p
                id="eliminar-direccion-descripcion"
                className="mt-2 text-sm text-slate-600"
              >
                ¿Seguro que quieres eliminar esta dirección? Los pedidos
                anteriores conservarán sus datos de entrega.
              </p>
              <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm font-medium text-slate-800">
                {direccionPendienteEliminar.direccion_completa}
              </p>
              {eliminarDireccionMutation.isError && (
                <p className="form-alert form-alert--error mt-3" role="alert">
                  {mensajeError(eliminarDireccionMutation.error)}
                </p>
              )}
              <div className="mt-5 flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={eliminarDireccionMutation.isPending}
                  onClick={() => setDireccionPendienteEliminar(null)}
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  disabled={eliminarDireccionMutation.isPending}
                  onClick={() =>
                    eliminarDireccionMutation.mutate(
                      direccionPendienteEliminar.id,
                    )
                  }
                >
                  {eliminarDireccionMutation.isPending
                    ? "Eliminando…"
                    : "Sí, eliminar"}
                </Button>
              </div>
            </section>
          </div>,
          document.body,
        )}
    </section>
  );
}
