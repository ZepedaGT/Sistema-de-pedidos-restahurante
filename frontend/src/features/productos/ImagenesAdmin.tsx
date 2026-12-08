import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Button } from "../../components/ui/Button";
import type { ImagenProducto, Producto } from "../../types/productos";
import {
  mensajeError,
  useEliminarImagen,
  useReordenarImagenes,
  useSubirImagenes,
} from "./useProductos";
import { ConfirmarEliminarImagen } from "./ConfirmarEliminarImagen";

export function ImagenesAdmin({ producto }: { producto: Producto }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDialogElement>(null);
  const subida = useSubirImagenes();
  const reordenamiento = useReordenarImagenes();
  const eliminacion = useEliminarImagen();
  const [seleccionadaId, setSeleccionadaId] = useState<string | null>(null);
  const [eliminar, setEliminar] = useState<ImagenProducto | null>(null);
  const [errorEliminacion, setErrorEliminacion] = useState("");
  const imagenes = [...producto.imagenes_productos].sort(
    (a, b) =>
      Number(b.es_imagen_principal) - Number(a.es_imagen_principal) ||
      a.orden_visualizacion - b.orden_visualizacion,
  );
  const seleccionada = imagenes.find((imagen) => imagen.id === seleccionadaId);
  const ocupado = subida.isPending || reordenamiento.isPending;

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (seleccionada && !eliminar && !panel.open) panel.showModal();
    if ((!seleccionada || eliminar) && panel.open) panel.close();
  }, [eliminar, seleccionada]);

  const cambiarPosicion = (destino: number) => {
    if (!seleccionada || destino < 0 || destino >= imagenes.length) return;
    const ordenadas = [...imagenes];
    const [imagen] = ordenadas.splice(
      ordenadas.findIndex((item) => item.id === seleccionada.id),
      1,
    );
    ordenadas.splice(destino, 0, imagen);
    reordenamiento.mutate({
      productoId: producto.id,
      orden: ordenadas.map((item) => item.id),
    });
  };

  const seleccionar = (event: ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!archivos.length) return;
    subida.mutate({ id: producto.id, archivos });
  };

  return (
    <section className="admin-images">
      <div className="admin-images__head">
        <div>
          <h3>Galería de imágenes</h3>
          <p aria-live="polite">
            {imagenes.length} de 8 imágenes · máximo 5 MB cada una
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={subida.isPending || imagenes.length >= 8}
          onClick={() => inputRef.current?.click()}
        >
          {subida.isPending ? "Subiendo…" : "Agregar imágenes"}
        </Button>
        <input
          ref={inputRef}
          className="visually-hidden"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={seleccionar}
        />
      </div>
      {(subida.isError || reordenamiento.isError) && (
        <p className="form-alert form-alert--error" role="alert">
          {mensajeError(subida.isError ? subida.error : reordenamiento.error)}
        </p>
      )}
      {imagenes.length ? (
        <div className="admin-images__grid">
          {imagenes.map((imagen, index) => (
            <button
              type="button"
              className={`admin-image${seleccionadaId === imagen.id ? " is-selected" : ""}`}
              key={imagen.id}
              aria-pressed={seleccionadaId === imagen.id}
              aria-label={`${imagen.es_imagen_principal ? "Imagen principal, " : ""}posición ${index + 1} de ${imagenes.length}; seleccionar imagen`}
              disabled={ocupado || eliminacion.isPending}
              onClick={() =>
                setSeleccionadaId((actual) =>
                  actual === imagen.id ? null : imagen.id,
                )
              }
            >
              <img src={imagen.url_imagen} alt="" />
              {imagen.es_imagen_principal && (
                <span className="admin-image__principal">Principal</span>
              )}
              <span className="admin-image__orden">
                Posición {index + 1}
              </span>
              {seleccionadaId === imagen.id && (
                <span className="admin-image__check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <p className="admin-empty">Este producto aún no tiene imágenes.</p>
      )}

      {seleccionada && !eliminar && (
        <dialog
          ref={panelRef}
          className="admin-image-panel"
          aria-labelledby="admin-image-panel-title"
          onCancel={(event) => {
            event.preventDefault();
            setSeleccionadaId(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setSeleccionadaId(null);
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSeleccionadaId(null);
            }
          }}
        >
          <div className="admin-image-panel__content">
            <header className="admin-image-panel__header">
              <div>
                <span className="eyebrow">IMAGEN SELECCIONADA</span>
                <h3 id="admin-image-panel-title">{producto.nombre}</h3>
              </div>
              <button
                type="button"
                className="admin-image-panel__close"
                aria-label="Cerrar acciones de imagen"
                onClick={() => setSeleccionadaId(null)}
              >
                ×
              </button>
            </header>
            <img
              className="admin-image-panel__preview"
              src={seleccionada.url_imagen}
              alt={`Vista previa de ${producto.nombre}`}
            />
            <p className="admin-image-panel__identifier">
              {producto.nombre} · {seleccionada.id}
            </p>
            <label className="field">
              <span>
                Posición actual: {seleccionada.es_imagen_principal
                  ? "Principal"
                  : `posición ${imagenes.findIndex((item) => item.id === seleccionada.id) + 1}`}
              </span>
              <select
                value={imagenes.findIndex(
                  (item) => item.id === seleccionada.id,
                )}
                disabled={ocupado || eliminacion.isPending}
                onChange={(event) =>
                  cambiarPosicion(Number(event.currentTarget.value))
                }
              >
                {imagenes.map((imagen, index) => {
                  const etiqueta =
                    index === 0
                      ? "Principal"
                      : index === 1
                        ? "Secundaria"
                        : index === 2
                          ? "Terciaria"
                          : index === 3
                            ? "Cuarta posición"
                            : `Posición ${index + 1}`;
                  const actual = imagen.id === seleccionada.id;
                  return (
                    <option key={imagen.id} value={index} disabled={actual}>
                      {etiqueta}{actual ? " (actual)" : ""}
                    </option>
                  );
                })}
              </select>
            </label>
            {reordenamiento.isPending && (
              <p className="admin-empty" role="status">
                Guardando el orden…
              </p>
            )}
            {eliminacion.isError && (
              <p className="form-alert form-alert--error" role="alert">
                {mensajeError(eliminacion.error)}
              </p>
            )}
            <Button
              type="button"
              variant="quiet"
              className="admin-image-panel__delete"
              disabled={eliminacion.isPending || ocupado}
              onClick={() => {
                setErrorEliminacion("");
                setSeleccionadaId(null);
                setEliminar(seleccionada);
              }}
            >
              Eliminar imagen
            </Button>
          </div>
        </dialog>
      )}

      <ConfirmarEliminarImagen
        abierto={eliminar !== null}
        imagen={eliminar}
        cargando={eliminacion.isPending}
        error={errorEliminacion}
        alCancelar={() => {
          if (!eliminacion.isPending) {
            setErrorEliminacion("");
            setEliminar(null);
          }
        }}
        alConfirmar={async () => {
          if (!eliminar) return;
          setErrorEliminacion("");
          try {
            await eliminacion.mutateAsync({
              productoId: producto.id,
              imagenId: eliminar.id,
            });
            setSeleccionadaId(null);
            setEliminar(null);
          } catch (error) {
            setErrorEliminacion(mensajeError(error));
          }
        }}
      />
    </section>
  );
}
