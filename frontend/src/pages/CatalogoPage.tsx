import { useState } from "react";
import { Icon } from "../components/ui/Icon";
import { EstadoVacio } from "../components/ui/EstadoVacio";
import { ProductoCard } from "../features/productos/ProductoCard";
import { mensajeError, useProductos } from "../features/productos/useProductos";
import "../features/productos/productos.css";

export function CatalogoPage() {
  const [buscar, setBuscar] = useState("");
  const [pagina, setPagina] = useState(1);
  const productos = useProductos({ buscar: buscar.trim() || undefined, pagina });
  const items = productos.data?.items ?? [];
  const paginaActual = productos.data?.pagina ?? pagina;
  const totalPaginas = productos.data?.total_paginas ?? 1;

  return (
    <section className="catalogo-page content-width">
      <header className="page-heading">
        <span className="eyebrow">RESTAURANTE · HECHO CON CUIDADO</span>
        <h1>
          Nuestro menú<span className="heading-period">.</span>
        </h1>
        <p>Encuentra tus favoritos y agrégalos al carrito cuando quieras.</p>
      </header>

      <label className="catalogo-search">
        <Icon name="search" size={19} />
        <input
          type="search"
          value={buscar}
          placeholder="Buscar por nombre o código"
          aria-label="Buscar productos"
          onChange={(event) => {
            setBuscar(event.currentTarget.value);
            setPagina(1);
          }}
        />
      </label>

      {productos.isPending && (
        <div className="loading-state">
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
          titulo="Aún no hay productos disponibles."
          mensaje="Estamos preparando el menú. Vuelve pronto."
        />
      )}
      {productos.isSuccess && items.length > 0 ? (
        <>
          <div className="productos-grid">
            {items.map((producto) => (
              <ProductoCard key={producto.id} producto={producto} />
            ))}
          </div>
          <nav className="catalogo-paginacion" aria-label="Paginación del menú">
            <button
              type="button"
              className="button button--secondary"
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
              className="button button--secondary"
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
  );
}
