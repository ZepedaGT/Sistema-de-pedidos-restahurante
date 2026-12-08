import { useState } from "react";
import { Icon } from "../components/ui/Icon";
import { EstadoVacio } from "../components/ui/EstadoVacio";
import { ProductoCard } from "../features/productos/ProductoCard";
import { mensajeError, useProductos } from "../features/productos/useProductos";
import "../features/productos/productos.css";

export function CatalogoPage() {
  const [buscar, setBuscar] = useState("");
  const [pagina, setPagina] = useState(1);
  const [categoriaId, setCategoriaId] = useState<string>();
  const categoriasQuery = useProductos({ pagina: 1, limite: 50 });
  const productos = useProductos({
    buscar: buscar.trim() || undefined,
    categoria_id: categoriaId,
    pagina,
  });
  const items = productos.data?.items ?? [];
  const paginaActual = productos.data?.pagina ?? pagina;
  const totalPaginas = productos.data?.total_paginas ?? 1;
  const categorias = (categoriasQuery.data?.items ?? []).reduce<
    { id: string; nombre: string; imagen: string | null }[]
  >((resultado, producto) => {
    const categoria = producto.categorias;
    if (!categoria) return resultado;

    const imagen =
      producto.imagenes_productos.find((item) => item.es_imagen_principal)
        ?.url_imagen ??
      producto.imagenes_productos[0]?.url_imagen ??
      null;
    const existente = resultado.find((item) => item.id === categoria.id);

    if (existente) {
      if (!existente.imagen && imagen) existente.imagen = imagen;
    } else {
      resultado.push({ ...categoria, imagen });
    }

    return resultado;
  }, []);

  return (
    <section className="content-width min-h-[min(760px,calc(100vh-150px))] py-8 pb-16 sm:py-12">
      <header id="inicio" className="mb-6 sm:mb-8">
        <span className="eyebrow">RESTAURANTE · HECHO CON CUIDADO</span>
        <h1 className="mb-2 mt-2 font-[var(--font-display)] text-4xl font-normal tracking-tight sm:text-5xl">
          Nuestro menú<span className="heading-period">.</span>
        </h1>
        <p className="m-0 max-w-xl text-xs leading-relaxed text-[var(--color-muted)] sm:text-sm">
          Encuentra tus favoritos y agrégalos al carrito cuando quieras.
        </p>
      </header>

      <label className="mb-7 flex min-h-12 w-full items-center gap-3 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 text-[var(--color-muted)] shadow-sm transition focus-within:border-[var(--color-red-light)] focus-within:ring-2 focus-within:ring-[var(--color-red)]/20">
        <Icon name="search" size={19} className="shrink-0" />
        <input
          type="search"
          value={buscar}
          placeholder="Buscar por nombre o código"
          aria-label="Buscar productos"
          className="min-w-0 flex-1 border-0 bg-transparent text-sm text-[var(--color-text)] outline-none placeholder:text-[var(--color-muted-dark)]"
          onChange={(event) => {
            setBuscar(event.currentTarget.value);
            setPagina(1);
          }}
        />
      </label>

      <section className="mb-8" aria-labelledby="categorias-titulo">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <span className="eyebrow">ENCUENTRA ALGO QUE TE GUSTE</span>
            <h2
              id="categorias-titulo"
              className="mb-0 mt-1 font-[var(--font-display)] text-2xl font-normal sm:text-3xl"
            >
              Explorar categorías
            </h2>
          </div>
          {categoriaId && (
            <button
              type="button"
              className="shrink-0 border-0 bg-transparent p-2 text-xs text-[#f08a93] underline underline-offset-4"
              onClick={() => {
                setCategoriaId(undefined);
                setPagina(1);
              }}
            >
              Ver todas
            </button>
          )}
        </div>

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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {categorias.map((categoria) => {
              const seleccionada = categoriaId === categoria.id;
              return (
                <button
                  key={categoria.id}
                  type="button"
                  aria-pressed={seleccionada}
                  className={`group relative min-w-0 overflow-hidden rounded-xl border bg-[var(--color-panel)] text-left shadow-md transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-red-light)] ${
                    seleccionada
                      ? "border-[var(--color-red-light)] ring-2 ring-[var(--color-red)]/40"
                      : "border-white/10 hover:border-[var(--color-red-light)]/70"
                  }`}
                  onClick={() => {
                    setCategoriaId(seleccionada ? undefined : categoria.id);
                    setPagina(1);
                  }}
                >
                  <div className="relative aspect-[1.8] overflow-hidden bg-gradient-to-br from-[#3b2225] to-[#171717]">
                    {categoria.imagen ? (
                      <img
                        src={categoria.imagen}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="grid h-full place-items-center text-3xl text-[#d94d5a]">
                        R
                      </span>
                    )}
                    <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3 text-sm font-semibold text-white sm:p-4">
                      <span className="min-w-0 truncate">{categoria.nombre}</span>
                      <Icon name="chevron" size={17} className="shrink-0" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section id="productos" className="scroll-mt-24" aria-labelledby="productos-titulo">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="eyebrow">
              {categoriaId ? "SELECCIÓN" : "RECIÉN PREPARADO"}
            </span>
            <h2
              id="productos-titulo"
              className="mb-0 mt-1 font-[var(--font-display)] text-2xl font-normal sm:text-3xl"
            >
              {categoriaId
                ? categorias.find((categoria) => categoria.id === categoriaId)
                    ?.nombre ?? "Productos"
                : "Nuestros productos"}
            </h2>
          </div>
          {productos.data && (
            <span className="pb-1 text-xs text-[var(--color-muted)]">
              {productos.data.total} productos
            </span>
          )}
        </div>

      {productos.isPending && (
        <div className="flex items-center gap-3 rounded-xl border border-white/10 p-5 text-sm text-[var(--color-muted)]">
          <Icon name="loader" className="spin" /> Cargando el menú…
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
        />
      )}
      {productos.isSuccess && items.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3 min-[520px]:gap-4 lg:grid-cols-3 xl:grid-cols-4">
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
              onClick={() => setPagina((actual) => actual - 1)}
            >
              Anterior
            </button>
            <span>
              Página {paginaActual} de {totalPaginas}
            </span>
            <button
              type="button"
              className="button button--secondary min-h-10 px-3 text-xs"
              disabled={
                pagina >= totalPaginas || productos.isFetching
              }
              onClick={() => setPagina((actual) => actual + 1)}
            >
              Siguiente
            </button>
          </nav>
        </>
      ) : null}
      </section>
    </section>
  );
}
