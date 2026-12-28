import { normalizarError } from "../../api/errors";

interface Props {
  error: unknown;
  onReintentar?: () => void;
}

export function EstadoError({ error, onReintentar }: Props) {
  const normalized = normalizarError(error);
  return (
    <div className="estado-error" role="alert">
      <p>{normalized.mensaje}</p>
      {normalized.requestId && (
        <small>Referencia de soporte: {normalized.requestId}</small>
      )}
      {onReintentar && (
        <button type="button" className="text-button" onClick={onReintentar}>
          Reintentar
        </button>
      )}
    </div>
  );
}
