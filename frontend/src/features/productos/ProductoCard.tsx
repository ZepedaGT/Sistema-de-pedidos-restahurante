import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { useCartStore } from "../../store/cartStore";
import type { Producto } from "../../types/productos";

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

export function ProductoCard({ producto }: { producto: Producto }) {
  const agregar = useCartStore((state) => state.agregar);
  const [agregado, setAgregado] = useState(false);
  const imagen =
    producto.imagenes_productos.find((item) => item.es_imagen_principal) ??
    producto.imagenes_productos[0];
  const disponible =
    producto.estado === "ACTIVO" && producto.existencia > 0;

  const anadirAlCarrito = () => {
    agregar({
      productoId: producto.id,
      nombre: producto.nombre,
      precio: Number(producto.precio),
      imagen: imagen?.url_imagen ?? null,
      stock: producto.existencia,
    });
    setAgregado(true);
    window.setTimeout(() => setAgregado(false), 1200);
  };

  return (
    <article className="producto-card">
      <div className="producto-card__imagen">
        {imagen ? (
          <img src={imagen.url_imagen} alt={producto.nombre} loading="lazy" />
        ) : (
          <span aria-hidden="true">R</span>
        )}
        {!disponible && (
          <span className="producto-card__agotado">Agotado</span>
        )}
      </div>
      <div className="producto-card__contenido">
        <div className="producto-card__meta">
          <span>{producto.categorias?.nombre ?? "Especialidad"}</span>
          <span>{disponible ? "Disponible" : "No disponible"}</span>
        </div>
        <h2>{producto.nombre}</h2>
        {producto.descripcion && <p>{producto.descripcion}</p>}
        <div className="producto-card__pie">
          <strong>{currency.format(Number(producto.precio))}</strong>
          <Button
            type="button"
            disabled={!disponible}
            onClick={anadirAlCarrito}
          >
            {agregado ? "Agregado" : "Agregar al carrito"}
          </Button>
        </div>
      </div>
    </article>
  );
}
