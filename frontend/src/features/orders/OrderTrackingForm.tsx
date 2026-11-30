import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { mensajeError } from "../../api/errors";
import { trackOrder } from "../../api/orders";
import { Icon } from "../../components/ui/Icon";
import type { PedidoResumen } from "../../types/orders";
import { codigoPedido } from "../../utils/pedidos";

const trackingSchema = z.object({
  numero_pedido: z.string().trim().min(3, "Escribe tu número de pedido."),
  token_seguimiento: z.string().uuid("Escribe un token de seguimiento válido."),
});

type TrackingValues = z.infer<typeof trackingSchema>;

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

function OrderResult({ pedido }: { pedido: PedidoResumen }) {
  return (
    <article className="tracking-result" aria-live="polite">
      <div className="tracking-result__top">
        <div>
          <span className="eyebrow">PEDIDO</span>
          <h3>{codigoPedido(pedido.numero_pedido)}</h3>
        </div>
        <span className="status-pill">
          {pedido.estado.replaceAll("_", " ")}
        </span>
      </div>
      <div className="tracking-result__rule" />
      <ul className="tracking-items">
        {pedido.detalles_pedidos.map((item, index) => (
          <li key={`${item.codigo_producto}-${index}`}>
            <span>
              {item.cantidad} × {item.nombre_producto}
            </span>
            <span>{currency.format(Number(item.subtotal))}</span>
          </li>
        ))}
      </ul>
      <div className="tracking-total">
        <span>Total</span>
        <strong>{currency.format(Number(pedido.total))}</strong>
      </div>
    </article>
  );
}

export function OrderTrackingForm({
  initialOrderNumber = "",
  initialToken = "",
}: {
  initialOrderNumber?: string;
  initialToken?: string;
}) {
  const [pedido, setPedido] = useState<PedidoResumen | null>(null);
  const mutation = useMutation({
    mutationFn: trackOrder,
    onSuccess: setPedido,
  });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TrackingValues>({
    resolver: zodResolver(trackingSchema),
    defaultValues: {
      numero_pedido: initialOrderNumber,
      token_seguimiento: initialToken,
    },
  });

  const onSubmit = handleSubmit(({ numero_pedido, token_seguimiento }) => {
    setPedido(null);
    mutation.mutate({
      numero: numero_pedido,
      token: token_seguimiento,
    });
  });

  return (
    <div className="tracking-panel">
      <div className="tracking-panel__intro">
        <span className="icon-tile">
          <Icon name="search" />
        </span>
        <div>
          <span className="eyebrow">SEGUIMIENTO</span>
          <h2>¿Dónde va tu pedido?</h2>
          <p>Consulta su estado con el número y el token del enlace recibido.</p>
        </div>
      </div>

      <form className="tracking-form" onSubmit={onSubmit} noValidate>
        <label className="field">
          <span>Número de pedido</span>
          <input
            autoComplete="off"
            placeholder="Ej. PED-..."
            aria-invalid={Boolean(errors.numero_pedido)}
            {...register("numero_pedido")}
          />
          {errors.numero_pedido && (
            <span className="field-error">{errors.numero_pedido.message}</span>
          )}
        </label>
        <label className="field">
          <span>Token de seguimiento</span>
          <input
            autoComplete="off"
            aria-invalid={Boolean(errors.token_seguimiento)}
            {...register("token_seguimiento")}
          />
          {errors.token_seguimiento && (
            <span className="field-error">
              {errors.token_seguimiento.message}
            </span>
          )}
        </label>
        <button
          className="button button--primary tracking-form__button"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? (
            <>
              <Icon name="loader" className="spin" /> Consultando
            </>
          ) : (
            <>
              Consultar <Icon name="arrow" size={18} />
            </>
          )}
        </button>
      </form>

      {mutation.isError && (
        <p className="form-alert form-alert--error" role="alert">
          {mensajeError(mutation.error)}
        </p>
      )}
      {pedido && <OrderResult pedido={pedido} />}
    </div>
  );
}
