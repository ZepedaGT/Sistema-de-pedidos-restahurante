import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { trackOrder } from "../../api/orders";
import { Icon } from "../../components/ui/Icon";
import type { PedidoResumen } from "../../types/orders";

const trackingSchema = z.object({
  numero_pedido: z.string().trim().min(3, "Escribe tu número de pedido."),
});

type TrackingValues = z.infer<typeof trackingSchema>;

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

function getErrorMessage(error: unknown) {
  const response = (error as { response?: { status?: number } } | undefined)
    ?.response;
  if (response?.status === 404)
    return "No encontramos ese pedido. Revisa el número.";
  if (!response)
    return "No se pudo conectar con el servidor. Intenta de nuevo.";
  return "No fue posible consultar el pedido. Intenta de nuevo.";
}

function OrderResult({ pedido }: { pedido: PedidoResumen }) {
  return (
    <article className="tracking-result" aria-live="polite">
      <div className="tracking-result__top">
        <div>
          <span className="eyebrow">PEDIDO</span>
          <h3>{pedido.numero_pedido}</h3>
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
}: {
  initialOrderNumber?: string;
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
    defaultValues: { numero_pedido: initialOrderNumber },
  });

  const onSubmit = handleSubmit(({ numero_pedido }) => {
    setPedido(null);
    mutation.mutate(numero_pedido);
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
          <p>Consulta su estado con el número que recibiste al confirmar.</p>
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
          {getErrorMessage(mutation.error)}
        </p>
      )}
      {pedido && <OrderResult pedido={pedido} />}
    </div>
  );
}
