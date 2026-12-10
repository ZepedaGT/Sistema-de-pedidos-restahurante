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
    <article className="min-w-0 rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 shadow-[var(--color-card-shadow)] transition hover:-translate-y-0.5 sm:p-3">
      <div className="relative aspect-square overflow-hidden rounded-[16px] bg-[var(--color-bg)]">
        {imagen ? (
          <img
            src={imagen.url_imagen}
            alt={producto.nombre}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="grid h-full place-items-center">
            <img
              src="/logo-liao.jpg"
              alt=""
              className="size-12 rounded-full border-2 border-white object-cover shadow-md"
            />
          </span>
        )}
        {producto.existencia <= 0 && (
          <span className="absolute bottom-2 right-2 rounded-full bg-[var(--color-red-dark)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
            Agotado
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col px-1 pb-1 pt-3">
        <span className="mb-1 truncate text-center text-[10px] font-extrabold uppercase tracking-wide text-[var(--color-red-dark)]">
          {producto.categorias?.nombre ?? "Especialidad"}
        </span>
        <h2 className="mb-1 mt-1 line-clamp-2 min-h-10 text-center text-[13px] font-extrabold uppercase leading-5 text-[var(--color-text)] sm:text-base">
          {producto.nombre}
        </h2>
        <p className="mb-0 line-clamp-2 min-h-8 text-center text-[10px] leading-4 text-[var(--color-muted)] sm:text-xs">
          {producto.descripcion || "\u00a0"}
        </p>
        <div className="mt-3 flex flex-col items-center gap-2">
          <strong className="whitespace-nowrap text-base font-extrabold tabular-nums text-[var(--color-text)] sm:text-lg">
            {currency.format(Number(producto.precio))}
          </strong>
          <Button
            type="button"
            disabled={!disponible}
            onClick={anadirAlCarrito}
            aria-label={`${agregado ? "Agregado" : "Agregar"} ${producto.nombre} al carrito`}
            fullWidth
            className="!min-h-11 !rounded-xl !px-2 !text-[10px] !font-extrabold uppercase leading-tight sm:!text-xs"
          >
            {agregado ? "AGREGADO" : "PEDIR ESTE PLATILLO"}
          </Button>
        </div>
      </div>
    </article>
  );
}
