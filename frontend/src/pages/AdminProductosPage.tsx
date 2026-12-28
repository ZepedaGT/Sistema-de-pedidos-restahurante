
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ImagenesAdmin } from "../features/productos/ImagenesAdmin";
import {
  mensajeError,
  useActualizarProducto,
  useAdminProductos,
  useCrearProducto,
  useDesactivarProducto,
  useSubirImagenes,
} from "../features/productos/useProductos";
import { ProductoForm } from "../features/productos/ProductoForm";
import type { CrearProductoInput, Producto } from "../types/productos";
import "../features/productos/productos.css";

export function AdminProductosPage() {
  const [params, setParams] = useSearchParams();
  const buscar = params.get("buscar") ?? "";
  const pagina = Math.max(1, Number(params.get("pagina")) || 1);
  const [gestionarId, setGestionarId] = useState<string | null>(null);
  const [editarId, setEditarId] = useState<string | null>(null);
  const [formularioNuevo, setFormularioNuevo] = useState(false);
  const [errorAccion, setErrorAccion] = useState("");
  const crear = useCrearProducto();
  const actualizar = useActualizarProducto();
  const desactivar = useDesactivarProducto();
  const subirImagenes = useSubirImagenes();
  const accionPendiente =
    crear.isPending || actualizar.isPending || subirImagenes.isPending;

  const productos = useAdminProductos({
    buscar: buscar.trim() || undefined,
    pagina,
  });

  const items = productos.data?.items ?? [];

  const seleccionado = items.find(
    (producto: Producto) => producto.id === gestionarId,
  );
  const productoEditado = items.find((producto) => producto.id === editarId);

  const guardarProducto = async (
    input: CrearProductoInput,
    archivos: File[],
  ) => {
    setErrorAccion("");
    let producto: Producto;
    try {
      producto = productoEditado
        ? await actualizar.mutateAsync({
            id: productoEditado.id,
            input,
          })
        : await crear.mutateAsync(input);
    } catch (error) {
      setErrorAccion(mensajeError(error));
      return;
    }
    setEditarId(null);
    setFormularioNuevo(false);
    if (archivos.length) {
      try {
        await subirImagenes.mutateAsync({ id: producto.id, archivos });
      } catch (error) {
        setErrorAccion(mensajeError(error));
      }
    }
  };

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
        <div className="flex flex-wrap gap-2">
          <Link className="button button--secondary" to="/admin/pedidos">
            Administrar pedidos
          </Link>
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              setEditarId(null);
              setFormularioNuevo(true);
              setErrorAccion("");
            }}
          >
            Crear producto
          </button>
        </div>
      </header>

      {errorAccion && !formularioNuevo && !editarId && (
        <p className="form-alert form-alert--error" role="alert">
          {errorAccion}
        </p>
      )}

      {formularioNuevo && (
        <ProductoForm
          key="nuevo-producto"
          pendiente={accionPendiente}
          error={errorAccion}
          onGuardar={guardarProducto}
          onCancelar={() => setFormularioNuevo(false)}
        />
      )}

      <div className="admin-filtros">
        <label className="field">
          <span>Buscar producto</span>
          <input
            type="search"
            value={buscar}
            placeholder="Nombre o código"
            onChange={(event) => {
              const valor = event.currentTarget.value;
              setParams((actual) => {
                actual.set("buscar", valor);
                actual.set("pagina", "1");
                return actual;
              });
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
                      onClick={() => {
                        setEditarId(producto.id);
                        setFormularioNuevo(false);
                        setErrorAccion("");
                      }}
                    >
                      Editar producto
                    </button>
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
                    <button
                      type="button"
                      className="button button--secondary"
                      disabled={desactivar.isPending}
                      onClick={async () => {
                        if (!window.confirm(`¿Desactivar ${producto.nombre}?`)) {
                          return;
                        }
                        setErrorAccion("");
                        try {
                          await desactivar.mutateAsync(producto.id);
                        } catch (error) {
                          setErrorAccion(mensajeError(error));
                        }
                      }}
                    >
                      Desactivar
                    </button>
                  </div>

                  {editarId === producto.id && (
                    <div className="admin-producto__gestion">
                      <ProductoForm
                        key={producto.id}
                        producto={producto}
                        pendiente={accionPendiente}
                        error={errorAccion}
                        onGuardar={guardarProducto}
                        onCancelar={() => setEditarId(null)}
                      />
                    </div>
                  )}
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
