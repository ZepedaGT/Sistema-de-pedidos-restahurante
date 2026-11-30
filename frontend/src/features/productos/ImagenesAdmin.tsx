import { useRef, type ChangeEvent } from "react";
import { Button } from "../../components/ui/Button";
import type { Producto } from "../../types/productos";
import {
  mensajeError,
  useEliminarImagen,
  useMarcarImagenPrincipal,
  useReordenarImagenes,
  useSubirImagenes,
} from "./useProductos";

export function ImagenesAdmin({ producto }: { producto: Producto }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const subida = useSubirImagenes();
  const principal = useMarcarImagenPrincipal();
  const reordenamiento = useReordenarImagenes();
  const eliminacion = useEliminarImagen();
  const imagenes = producto.imagenes_productos;
  const errorMutation = [subida, principal, reordenamiento, eliminacion].find(
    (mutation) => mutation.isError,
  );

  const mover = (indice: number, direccion: -1 | 1) => {
    const destino = indice + direccion;
    if (indice <= 0 || destino <= 0 || destino >= imagenes.length) return;

    const ordenadas = [...imagenes];
    [ordenadas[indice], ordenadas[destino]] = [
      ordenadas[destino],
      ordenadas[indice],
    ];
    reordenamiento.mutate({
      productoId: producto.id,
      orden: ordenadas.map((imagen) => imagen.id),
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
          <h3>Imágenes</h3>
          <p>{imagenes.length} de 8 imágenes · máximo 5 MB cada una</p>
          <p>
            La principal siempre aparece primero; ordena las demás con Subir y
            Bajar.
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
      {errorMutation?.isError && (
        <p className="form-alert form-alert--error" role="alert">
          {mensajeError(errorMutation.error)}
        </p>
      )}
      {reordenamiento.isPending && (
        <p className="admin-empty" role="status">
          Guardando el orden de las imágenes…
        </p>
      )}
      {imagenes.length ? (
        <div className="admin-images__grid">
          {imagenes.map((imagen, index) => (
            <article className="admin-image" key={imagen.id}>
              <img src={imagen.url_imagen} alt={producto.nombre} />
              {imagen.es_imagen_principal && (
                <span className="admin-image__principal">Principal</span>
              )}
              <span className="admin-image__orden">
                Posición {index + 1}
              </span>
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
                  variant="secondary"
                  disabled={
                    index <= 1 ||
                    reordenamiento.isPending ||
                    principal.isPending ||
                    eliminacion.isPending
                  }
                  onClick={() => mover(index, -1)}
                  aria-label={`Subir ${producto.nombre}, posición ${index + 1}`}
                >
                  Subir
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={
                    index === 0 ||
                    index === imagenes.length - 1 ||
                    reordenamiento.isPending ||
                    principal.isPending ||
                    eliminacion.isPending
                  }
                  onClick={() => mover(index, 1)}
                  aria-label={`Bajar ${producto.nombre}, posición ${index + 1}`}
                >
                  Bajar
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
