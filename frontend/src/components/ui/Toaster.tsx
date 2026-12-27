import { useEffect } from "react";
import { useUiStore } from "../../store/uiStore";

export function Toaster() {
  const toasts = useUiStore((state) => state.toasts);
  const quitar = useUiStore((state) => state.quitar);

  useEffect(() => {
    const temporizadores = toasts.map((toast) =>
      window.setTimeout(() => quitar(toast.id), toast.duracion),
    );
    return () => temporizadores.forEach((timer) => window.clearTimeout(timer));
  }, [toasts, quitar]);

  return (
    <div
      className="toaster"
      role="status"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.tipo}`}>
          <span>{toast.mensaje}</span>
          <button type="button" onClick={() => quitar(toast.id)}>
            Cerrar
          </button>
        </div>
      ))}
    </div>
  );
}
