
import { useState } from "react";
import { ImagenesAdmin } from "../features/productos/ImagenesAdmin";
import {
  mensajeError,
  useAdminProductos,
} from "../features/productos/useProductos";
import type { Producto } from "../types/productos";
import "../features/productos/productos.css";

export function AdminProductosPage() {
  const [buscar, setBuscar] = useState("");
  const [pagina, setPagina] = useState(1);
  const [gestionarId, setGestionarId] = useState<string | null>(null);

  const productos = useAdminProductos({
    buscar: buscar.trim() || undefined,
    pagina,
  });

  const items = productos.data?.items ?? [];

  const seleccionado = items.find(
    (producto: Producto) => producto.id === gestionarId,
  );

  return (
    <section className="admin-productos-page content-width">
      <header className="page-heading admin-productos-heading">
        <div>
          <span className="eyebrow">ADMINISTRACIÓN</span>
          <h1>
            Gestión de imágenes
            <span className="heading-period">.</span>
          </h1>
          <p>Administra las fotografías de los productos de la tienda.</p>
        </div>
      </header>

      <div className="admin-filtros">
        <label className="field">
          <span>Buscar producto</span>
          <input
            type="search"
            value={buscar}
            placeholder="Nombre o código"
            onChange={(event) => {
              setBuscar(event.currentTarget.value);
              setPagina(1);
            }}
          />
        </label>
      </div>

      {productos.isPending && (
        <div className="loading-state">
          Cargando productos…
        </div>
      )}

      {productos.isError && (
        <p className="form-alert form-alert--error" role="alert">
          {mensajeError(productos.error)}
          <button
            type="button"
            className="text-button"
            onClick={() => void productos.refetch()}
          >
            Reintentar
          </button>
        </p>
      )}

      {productos.isSuccess && items.length > 0 && (
        <>
          <div className="admin-lista">
            {items.map((producto) => {
              const imagen =
                producto.imagenes_productos.find(
                  (item) => item.es_imagen_principal,
                ) ?? producto.imagenes_productos[0];

              return (
                <article
                  className="admin-producto"
                  key={producto.id}
                >
                  <div className="admin-producto__imagen">
                    {imagen ? (
                      <img
                        src={imagen.url_imagen}
                        alt={producto.nombre}
                        loading="lazy"
                      />
                    ) : (
                      <span>Sin imagen</span>
                    )}
                  </div>

                  <div className="admin-producto__info">
                    <span className="eyebrow">
                      {producto.codigo_producto}
                    </span>
                    <h2>{producto.nombre}</h2>
                    <p>Gestión de fotografías del producto</p>
                  </div>

                  <div className="admin-producto__acciones">
                    <button
                      type="button"
                      className="button button--secondary"
                      onClick={() =>
                        setGestionarId((actual) =>
                          actual === producto.id
                            ? null
                            : producto.id,
                        )
                      }
                    >
                      {gestionarId === producto.id
                        ? "Cerrar imágenes"
                        : "Gestionar imágenes"}
                    </button>
                  </div>

                  {gestionarId === producto.id && (
                    <div className="admin-producto__gestion">
                      <ImagenesAdmin producto={producto} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <nav
            className="catalogo-paginacion"
            aria-label="Paginación admin"
          >
            <button
              type="button"
              className="button button--secondary"
              disabled={pagina <= 1 || productos.isFetching}
              onClick={() => setPagina((actual) => actual - 1)}
            >
              Anterior
            </button>

            <span>
              Página {productos.data.pagina} de{" "}
              {productos.data.total_paginas}
            </span>

            <button
              type="button"
              className="button button--secondary"
              disabled={
                pagina >= productos.data.total_paginas ||
                productos.isFetching
              }
              onClick={() => setPagina((actual) => actual + 1)}
            >
              Siguiente
            </button>
          </nav>
        </>
      )}

      {productos.isSuccess && items.length === 0 && (
        <div className="loading-state">
          No se encontraron productos.
        </div>
      )}

      {seleccionado && (
        <div className="admin-selection-note" aria-live="polite">
          Gestionando imágenes: {seleccionado.nombre}
        </div>
      )}
    </section>
  );
}
