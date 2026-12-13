import { useEffect, useRef, useState, type ChangeEvent } from "react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

interface SelectorComprobanteProps {
  onChange: (archivo: File | null) => void;
  disabled?: boolean;
  buttonLabel?: string;
}

export function SelectorComprobante({
  onChange,
  disabled = false,
  buttonLabel = "Adjuntar imagen",
}: SelectorComprobanteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  const seleccionar = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const nuevoArchivo = input.files?.[0] ?? null;
    input.value = "";
    if (!nuevoArchivo) return;

    if (!TIPOS_PERMITIDOS.includes(nuevoArchivo.type)) {
      setError("Selecciona una imagen JPG, PNG o WEBP.");
      return;
    }
    if (nuevoArchivo.size > MAX_FILE_SIZE) {
      setError("La imagen debe pesar máximo 5 MB.");
      return;
    }

    setError("");
    setPreview(URL.createObjectURL(nuevoArchivo));
    onChange(nuevoArchivo);
  };

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-sm font-semibold text-slate-900">
        Comprobante de transferencia{" "}
        <span className="font-normal">(opcional)</span>
      </p>
      <p className="mt-1 text-xs text-slate-600">
        JPG, PNG o WEBP · máximo 5 MB
      </p>
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={seleccionar}
        disabled={disabled}
      />
      {preview ? (
        <div className="mt-3 space-y-3">
          <img
            src={preview}
            alt="Vista previa del comprobante"
            className="h-44 w-full rounded-xl bg-slate-50 object-contain"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="button button--secondary"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
            >
              Cambiar imagen
            </button>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => {
                setPreview("");
                onChange(null);
                setError("");
              }}
              disabled={disabled}
            >
              Quitar imagen
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="button button--secondary mt-3"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          {buttonLabel}
        </button>
      )}
      {error && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
