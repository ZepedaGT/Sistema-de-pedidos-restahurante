import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { mensajeError } from "../../api/errors";
import { getOrderReceipt, uploadOrderReceipt } from "../../api/orders";
import { SelectorComprobante } from "./SelectorComprobante";

interface BoletaPedidoProps {
  pedidoId: string;
  metodoPago: string;
  tieneComprobante: boolean;
}

export function BoletaPedido({
  pedidoId,
  metodoPago,
  tieneComprobante,
}: BoletaPedidoProps) {
  const queryClient = useQueryClient();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [confirmacion, setConfirmacion] = useState("");
  const [errorConsulta, setErrorConsulta] = useState("");
  const [abriendo, setAbriendo] = useState(false);
  const carga = useMutation({
    mutationFn: (file: File) => uploadOrderReceipt(pedidoId, file),
    onSuccess: () => {
      setArchivo(null);
      setConfirmacion("Boleta agregada correctamente.");
      void queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    },
  });

  if (metodoPago !== "TRANSFERENCIA") return null;

  const abrirBoleta = async () => {
    const ventana = window.open("about:blank", "_blank");
    if (!ventana) {
      setErrorConsulta("Permite las ventanas emergentes para abrir la boleta.");
      return;
    }

    ventana.opener = null;
    setErrorConsulta("");
    setAbriendo(true);
    try {
      const resultado = await getOrderReceipt(pedidoId);
      ventana.location.href = resultado.comprobante_url;
    } catch (error) {
      ventana.close();
      setErrorConsulta(mensajeError(error));
    } finally {
      setAbriendo(false);
    }
  };

  if (tieneComprobante) {
    return (
      <div className="mt-3">
        <button
          type="button"
          className="button button--secondary"
          disabled={abriendo}
          onClick={() => void abrirBoleta()}
        >
          {abriendo ? "Abriendo…" : "Ver boleta"}
        </button>
        {errorConsulta && (
          <p className="mt-2 text-sm text-red-700" role="alert">
            {errorConsulta}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-3">
      <SelectorComprobante
        onChange={(file) => {
          setArchivo(file);
          if (file) setConfirmacion("");
        }}
        disabled={carga.isPending}
        buttonLabel="Agregar boleta"
      />
      {carga.isError && archivo && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {mensajeError(carga.error)}
        </p>
      )}
      {archivo && (
        <button
          type="button"
          className="button button--primary mt-3"
          disabled={carga.isPending}
          onClick={() => carga.mutate(archivo)}
        >
          {carga.isPending ? "Subiendo…" : "Subir boleta"}
        </button>
      )}
      {confirmacion && (
        <p className="mt-2 text-sm text-green-700" role="status">
          {confirmacion}
        </p>
      )}
    </div>
  );
}
