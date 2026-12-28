import { useSearchParams } from "react-router-dom";
import { Icon } from "../components/ui/Icon";
import { EstadoVacio } from "../components/ui/EstadoVacio";
import { ProductoCard } from "../features/productos/ProductoCard";
import {
  mensajeError,
  useProductos,
} from "../features/productos/useProductos";
import "../features/productos/productos.css";

type CategoriaChip = { id: string | undefined; nombre: string };

export function CatalogoPage() {
  const [params, setParams] = useSearchParams();
  const buscar = params.get("buscar") ?? "";
  const pagina = Math.max(1, Number(params.get("pagina")) || 1);
  const categoriaId = params.get("categoria") || undefined;

  const categoriasQuery = useProductos({ pagina: 1, limite: 50 });

  const productos = useProductos({
    buscar: buscar.trim() || undefined,
    categoria_id: categoriaId,
    pagina,
  });

  const items = productos.data?.items ?? [];
  const paginaActual = productos.data?.pagina ?? pagina;
  const totalPaginas = productos.data?.total_paginas ?? 1;

  // Categorías únicas a partir de los productos cargados
  const categorias = (categoriasQuery.data?.items ?? []).reduce<
    { id: string; nombre: string }[]
  >((resultado, producto) => {
    const categoria = producto.categorias;
    if (categoria && !resultado.some((item) => item.id === categoria.id)) {
      resultado.push({ id: categoria.id, nombre: categoria.nombre });
    }
    return resultado;
  }, []);

  const chips: CategoriaChip[] = [
    { id: undefined, nombre: "Todas" },
    ...categorias,
  ];

  const categoriaActual = categorias.find(
    (categoria) => categoria.id === categoriaId,
  );

  const limpiarBusqueda = () => {
    setParams((actual) => {
      actual.delete("buscar");
      actual.set("pagina", "1");
      return actual;
    });
  };

  return (
    <section className="content-width min-h-[min(760px,calc(100vh-150px))] pb-16 pt-3 sm:pt-6">
      {/* Búsqueda */}
      <label className="mb-3 flex min-h-12 w-full items-center gap-3 rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-[var(--color-muted)] shadow-[var(--color-card-shadow)] transition focus-within:border-[var(--color-red)] focus-within:ring-2 focus-within:ring-[var(--color-red)]/20">
        <Icon name="search" size={19} className="shrink-0" />

        <input
          type="search"
          value={buscar}
          placeholder="Buscar por nombre o código"
          aria-label="Buscar productos"
          className="min-w-0 flex-1 border-0 bg-transparent text-sm text-[var(--color-text)] outline-none placeholder:text-[var(--color-muted-dark)]"
          onChange={(event) => {
            setParams((actual) => {
              actual.set("buscar", event.currentTarget.value);
              actual.set("pagina", "1");
              return actual;
            });
          }}
        />

        {buscar && (
          <button
            type="button"
            aria-label="Limpiar búsqueda"
            className="grid size-11 shrink-0 place-items-center rounded-lg text-[var(--color-muted)] hover:text-[var(--color-text)]"
            onClick={limpiarBusqueda}
          >
            <Icon name="x" size={16} />
          </button>
        )}
      </label>

      {/* Categorías */}
      <section className="mb-5" aria-labelledby="categorias-titulo">
        <h2 id="categorias-titulo" className="sr-only">
          Categorías
        </h2>

        {categoriasQuery.isError && (
          <div className="form-alert form-alert--error" role="alert">
            {mensajeError(categoriasQuery.error)}
            <button
              type="button"
              className="text-button"
              onClick={() => void categoriasQuery.refetch()}
            >
              Reintentar
            </button>
          </div>
        )}

        {categorias.length > 0 && (
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {chips.map((categoria) => {
              const seleccionada = categoriaId === categoria.id;

              return (
                <button
                  key={categoria.id ?? "todas"}
                  type="button"
                  aria-pressed={seleccionada}
                  className={`min-h-11 shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-red-dark)] ${
                    seleccionada
                      ? "border-[var(--color-red-light)] bg-[var(--color-red)] text-white"
                      : "border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-red-light)]"
                  }`}
                  onClick={() => {
                    setParams((actual) => {
                      if (categoria.id) actual.set("categoria", categoria.id);
                      else actual.delete("categoria");
                      actual.set("pagina", "1");
                      return actual;
                    });
                  }}
                >
                  {categoria.nombre}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Productos */}
      <section
        id="productos"
        className="scroll-mt-24"
        aria-labelledby="productos-titulo"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 shadow-[var(--color-card-shadow)]">
          <div>
            <span className="eyebrow font-extrabold text-[var(--color-red-dark)]">
              {categoriaId ? "SELECCIÓN" : "RECIÉN PREPARADO"}
            </span>

            <h2
              id="productos-titulo"
              className="mb-0 mt-1 font-[var(--font-display)] text-xl font-extrabold uppercase sm:text-2xl"
            >
              {categoriaActual?.nombre ?? "Nuestros productos"}
            </h2>
          </div>

          {productos.data && (
            <span className="rounded-full bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-muted)]">
              {productos.data.total} productos
            </span>
          )}
        </div>

        {productos.isPending && (
          <div className="flex items-center gap-3 rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-sm text-[var(--color-muted)]">
            <Icon name="loader" className="spin" />
            Cargando el menú…
          </div>
        )}

        {productos.isError && (
          <div className="form-alert form-alert--error" role="alert">
            {mensajeError(productos.error)}
            <button
              type="button"
              className="text-button"
              onClick={() => void productos.refetch()}
            >
              Reintentar
            </button>
          </div>
        )}

        {productos.isSuccess && items.length === 0 && (
          <EstadoVacio
            titulo={
              buscar || categoriaId
                ? "No encontramos productos con esos filtros."
                : "Aún no hay productos disponibles."
            }
            mensaje={
              buscar || categoriaId
                ? "Prueba con otra búsqueda o categoría."
                : "Estamos preparando el menú. Vuelve pronto."
            }
            accion={
              buscar || categoriaId ? (
                <button
                  type="button"
                  className="button button--secondary min-h-10 px-3 text-xs"
                  onClick={() => {
                    limpiarBusqueda();
                    setParams((actual) => {
                      actual.delete("categoria");
                      actual.set("pagina", "1");
                      return actual;
                    });
                  }}
                >
                  Quitar filtros
                </button>
              ) : undefined
            }
          />
        )}

        {productos.isSuccess && items.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-2.5 min-[520px]:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((producto) => (
                <ProductoCard key={producto.id} producto={producto} />
              ))}
            </div>

            <nav
              className="mt-7 flex flex-wrap items-center justify-center gap-3 text-xs text-[var(--color-muted)]"
              aria-label="Paginación del menú"
            >
              <button
                type="button"
                className="button button--secondary min-h-10 px-3 text-xs"
                disabled={pagina <= 1 || productos.isFetching}
                onClick={() =>
                  setParams((actual) => {
                    actual.set("pagina", String(pagina - 1));
                    return actual;
                  })
                }
              >
                Anterior
              </button>

              <span>
                Página {paginaActual} de {totalPaginas}
              </span>

              <button
                type="button"
                className="button button--secondary min-h-10 px-3 text-xs"
                disabled={pagina >= totalPaginas || productos.isFetching}
                onClick={() =>
                  setParams((actual) => {
                    actual.set("pagina", String(pagina + 1));
                    return actual;
                  })
                }
              >
                Siguiente
              </button>
            </nav>
          </>
        )}
      </section>
    </section>
  );
}