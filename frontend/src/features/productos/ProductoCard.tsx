import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Icon } from "../../components/ui/Icon";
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
    <article className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#242424] to-[#191919] shadow-lg transition hover:border-white/20">
      <div className="relative aspect-[4/3] overflow-hidden bg-[radial-gradient(ellipse_at_50%_50%,rgba(181,18,36,0.2),transparent_65%),#202020]">
        {imagen ? (
          <img
            src={imagen.url_imagen}
            alt={producto.nombre}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="grid h-full place-items-center font-[var(--font-display)] text-5xl italic text-[#d94d5a]">
            R
          </span>
        )}
        {!disponible && (
          <span className="absolute bottom-2 right-2 rounded-full bg-black/85 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-[#f0a3aa]">
            Agotado
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col p-3 sm:p-4">
        <div className="flex min-w-0 items-center justify-between gap-2 text-[9px] uppercase tracking-wider text-[var(--color-muted)]">
          <span className="truncate">{producto.categorias?.nombre ?? "Especialidad"}</span>
          {disponible && (
            <span className="shrink-0 text-[#c99a9e]">Disponible</span>
          )}
        </div>
        <h2 className="mb-1 mt-2 line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-[var(--color-text)] sm:text-base">
          {producto.nombre}
        </h2>
        <p className="mb-0 line-clamp-2 min-h-8 text-[10px] leading-4 text-[var(--color-muted)] sm:text-xs">
          {producto.descripcion || "\u00a0"}
        </p>
        <div className="mt-3 flex flex-col items-stretch gap-2 min-[390px]:flex-row min-[390px]:items-center min-[390px]:justify-between">
          <strong className="whitespace-nowrap text-sm tabular-nums text-[#f4e7e8] sm:text-base">
            {currency.format(Number(producto.precio))}
          </strong>
          <Button
            type="button"
            disabled={!disponible}
            onClick={anadirAlCarrito}
            aria-label={`${agregado ? "Agregado" : "Agregar"} ${producto.nombre} al carrito`}
            className="!min-h-10 !px-2.5 !text-[10px] leading-none"
          >
            <Icon name="shoppingCart" size={14} />
            {agregado ? "Agregado" : "Agregar"}
          </Button>
        </div>
      </div>
    </article>
  );
}
