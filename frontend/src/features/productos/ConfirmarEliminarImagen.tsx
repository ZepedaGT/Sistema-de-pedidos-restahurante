import { useEffect, useRef } from "react";
import { Button } from "../../components/ui/Button";
import type { ImagenProducto } from "../../types/productos";

interface ConfirmarEliminarImagenProps {
  abierto: boolean;
  imagen: ImagenProducto | null;
  alCancelar: () => void;
  alConfirmar: () => void | Promise<void>;
  cargando: boolean;
  error?: string;
}

export function ConfirmarEliminarImagen({
  abierto,
  imagen,
  alCancelar,
  alConfirmar,
  cargando,
  error,
}: ConfirmarEliminarImagenProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (abierto && !dialog.open) dialog.showModal();
    if (!abierto && dialog.open) dialog.close();
  }, [abierto]);

  if (!imagen) return null;

  return (
    <dialog
      ref={dialogRef}
      className="confirmar-eliminar-imagen"
      aria-labelledby="confirmar-eliminar-imagen-titulo"
      aria-describedby="confirmar-eliminar-imagen-descripcion"
      onCancel={(event) => {
        event.preventDefault();
        if (!cargando) alCancelar();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !cargando) alCancelar();
      }}
    >
      <div className="confirmar-eliminar-imagen__contenido">
        <h2 id="confirmar-eliminar-imagen-titulo">
          ¿Eliminar esta imagen?
        </h2>
        <p id="confirmar-eliminar-imagen-descripcion">
          Esta fotografía se eliminará permanentemente del producto.
        </p>
        <img src={imagen.url_imagen} alt="Vista previa de la imagen a eliminar" />
        <div className="confirmar-eliminar-imagen__acciones">
          <Button
            type="button"
            variant="secondary"
            disabled={cargando}
            onClick={alCancelar}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            className="confirmar-eliminar-imagen__confirmar"
            disabled={cargando}
            onClick={() => void alConfirmar()}
          >
            {cargando ? "Eliminando…" : "Eliminar imagen"}
          </Button>
        </div>
        {error && (
          <p className="form-alert form-alert--error" role="alert">
            {error}
          </p>
        )}
      </div>
    </dialog>
  );
}
