import { useRef, type ChangeEvent } from "react";
import { Button } from "../../components/ui/Button";
import type { Producto } from "../../types/productos";
import {
  mensajeError,
  useEliminarImagen,
  useMarcarImagenPrincipal,
  useSubirImagenes,
} from "./useProductos";

export function ImagenesAdmin({ producto }: { producto: Producto }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const subida = useSubirImagenes();
  const principal = useMarcarImagenPrincipal();
  const eliminacion = useEliminarImagen();
  const imagenes = producto.imagenes_productos;
  const errorMutation = [subida, principal, eliminacion].find(
    (mutation) => mutation.isError,
  );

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
          <h3>Imágenes</h3>
          <p>{imagenes.length} de 8 imágenes · máximo 5 MB cada una</p>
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
      {errorMutation?.isError && (
        <p className="form-alert form-alert--error" role="alert">
          {mensajeError(errorMutation.error)}
        </p>
      )}
      {imagenes.length ? (
        <div className="admin-images__grid">
          {imagenes.map((imagen) => (
            <article className="admin-image" key={imagen.id}>
              <img src={imagen.url_imagen} alt={producto.nombre} />
              {imagen.es_imagen_principal && (
                <span className="admin-image__principal">Principal</span>
              )}
              <div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={
                    imagen.es_imagen_principal || principal.isPending
                  }
                  onClick={() =>
                    principal.mutate({
                      productoId: producto.id,
                      imagenId: imagen.id,
                    })
                  }
                >
                  Hacer principal
                </Button>
                <Button
                  type="button"
                  variant="quiet"
                  disabled={eliminacion.isPending}
                  onClick={() =>
                    eliminacion.mutate({
                      productoId: producto.id,
                      imagenId: imagen.id,
                    })
                  }
                >
                  Eliminar
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="admin-empty">Este producto aún no tiene imágenes.</p>
      )}
    </section>
  );
}
