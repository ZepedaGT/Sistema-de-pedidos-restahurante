import { useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import type { Producto } from "../../types/productos";
import { mensajeError, useAjustarStock } from "./useProductos";

export function StockAdmin({ producto }: { producto: Producto }) {
  const ajuste = useAjustarStock();
  const [tipo, setTipo] = useState<"ENTRADA" | "SALIDA">("ENTRADA");
  const [cantidad, setCantidad] = useState("1");
  const [motivo, setMotivo] = useState("");

  const enviar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ajuste.mutate(
      {
        id: producto.id,
        input: {
          tipo_movimiento: tipo,
          cantidad: Number(cantidad),
          motivo: motivo.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          setCantidad("1");
          setMotivo("");
        },
      },
    );
  };

  return (
    <form className="admin-inline-form" onSubmit={enviar}>
      <strong>Existencia: {producto.existencia}</strong>
      <label className="field">
        <span>Movimiento</span>
        <select
          value={tipo}
          onChange={(event) =>
            setTipo(event.currentTarget.value as "ENTRADA" | "SALIDA")
          }
        >
          <option value="ENTRADA">Entrada</option>
          <option value="SALIDA">Salida</option>
        </select>
      </label>
      <label className="field">
        <span>Cantidad</span>
        <input
          type="number"
          required
          min="1"
          max="1000000"
          value={cantidad}
          onChange={(event) => setCantidad(event.currentTarget.value)}
        />
      </label>
      <label className="field">
        <span>Motivo (opcional)</span>
        <input
          maxLength={500}
          value={motivo}
          onChange={(event) => setMotivo(event.currentTarget.value)}
        />
      </label>
      <Button type="submit" disabled={ajuste.isPending}>
        {ajuste.isPending ? "Guardando…" : "Ajustar stock"}
      </Button>
      {ajuste.isError && (
        <p className="form-alert form-alert--error" role="alert">
          {mensajeError(ajuste.error)}
        </p>
      )}
    </form>
  );
}
