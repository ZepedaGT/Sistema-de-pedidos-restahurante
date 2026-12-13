import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { useCartStore } from "../../store/cartStore";
import type { Producto } from "../../types/productos";

const currency = new Intl.NumberFormat("es-GT", {
  style: "currency",
  currency: "GTQ",
});

export function ProductoCard({ producto }: { producto: Producto }) {
  const agregar = useCartStore((state) => state.agregar);
  const cantidadEnCarrito = useCartStore(
    (state) =>
      state.items.find((item) => item.productoId === producto.id)?.cantidad ??
      0,
  );
  const navigate = useNavigate();
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [cantidad, setCantidad] = useState(1);
  const imagen =
    producto.imagenes_productos.find((item) => item.es_imagen_principal) ??
    producto.imagenes_productos[0];
  const disponible = producto.estado === "ACTIVO" && producto.existencia > 0;
  const maximoAgregar = Math.min(producto.existencia, 50) - cantidadEnCarrito;

  const anadirAlCarrito = () => {
    agregar(
      {
        productoId: producto.id,
        nombre: producto.nombre,
        precio: Number(producto.precio),
        imagen: imagen?.url_imagen ?? null,
        stock: producto.existencia,
      },
      cantidad,
    );
    setPanelAbierto(false);
  };

  const continuarAlPedido = () => {
    anadirAlCarrito();
    navigate("/checkout");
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
            disabled={!disponible || maximoAgregar <= 0}
            onClick={() => {
              setCantidad(1);
              setPanelAbierto(true);
            }}
            aria-label={`Elegir cantidad de ${producto.nombre}`}
            fullWidth
            className="!min-h-11 !rounded-xl !px-2 !text-[10px] !font-extrabold uppercase leading-tight sm:!text-xs"
          >
            PEDIR ESTE PLATILLO
          </Button>
        </div>
      </div>
      {panelAbierto &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setPanelAbierto(false);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby={`producto-panel-${producto.id}`}
              className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="eyebrow">AGREGAR AL PEDIDO</span>
                  <h2
                    id={`producto-panel-${producto.id}`}
                    className="mt-1 text-xl font-extrabold"
                  >
                    {producto.nombre}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {currency.format(Number(producto.precio))} por unidad
                  </p>
                </div>
                <button
                  type="button"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-slate-100 text-xl"
                  aria-label="Cerrar panel"
                  onClick={() => setPanelAbierto(false)}
                >
                  ×
                </button>
              </div>
              <div className="mt-5 flex items-center justify-between rounded-2xl bg-slate-50 p-3">
                <span className="font-semibold">Cantidad</span>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    className="grid size-10 place-items-center rounded-full border border-slate-300 text-xl disabled:opacity-40"
                    aria-label="Reducir cantidad"
                    disabled={cantidad <= 1}
                    onClick={() =>
                      setCantidad((actual) => Math.max(1, actual - 1))
                    }
                  >
                    −
                  </button>
                  <span
                    className="min-w-6 text-center font-bold"
                    aria-live="polite"
                  >
                    {cantidad}
                  </span>
                  <button
                    type="button"
                    className="grid size-10 place-items-center rounded-full border border-slate-300 text-xl disabled:opacity-40"
                    aria-label="Aumentar cantidad"
                    disabled={cantidad >= maximoAgregar}
                    onClick={() =>
                      setCantidad((actual) =>
                        Math.min(actual + 1, maximoAgregar),
                      )
                    }
                  >
                    +
                  </button>
                </div>
              </div>
              <p className="mt-3 text-right text-sm text-slate-600">
                Subtotal:{" "}
                <strong className="text-slate-900">
                  {currency.format(Number(producto.precio) * cantidad)}
                </strong>
              </p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={anadirAlCarrito}
                >
                  Seguir comprando
                </Button>
                <Button type="button" onClick={continuarAlPedido}>
                  Hacer pedido
                </Button>
              </div>
            </section>
          </div>,
          document.body,
        )}
    </article>
  );
}
