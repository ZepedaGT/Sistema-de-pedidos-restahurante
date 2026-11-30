import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { EstadoVacio } from "../components/ui/EstadoVacio";
import { ImagenesAdmin } from "../features/productos/ImagenesAdmin";
import { ProductoForm } from "../features/productos/ProductoForm";
import { StockAdmin } from "../features/productos/StockAdmin";
import {
  mensajeError,
  useActualizarProducto,
  useAdminProductos,
  useCrearProducto,
  useDesactivarProducto,
  useSubirImagenes,
} from "../features/productos/useProductos";
import type {
  ActualizarProductoInput,
  CrearProductoInput,
  EstadoProducto,
  Producto,
} from "../types/productos";
import "../features/productos/productos.css";

export function AdminProductosPage() {
  const [buscar, setBuscar] = useState("");
  const [estado, setEstado] = useState<EstadoProducto | "">("");
  const [categoriaId, setCategoriaId] = useState("");
  const [pagina, setPagina] = useState(1);
  const [crear, setCrear] = useState(false);
  const [editarId, setEditarId] = useState<string | null>(null);
  const [gestionarId, setGestionarId] = useState<string | null>(null);
  const [productoCreadoParaEdicion, setProductoCreadoParaEdicion] =
    useState<Producto | null>(null);
  const [errorGuardar, setErrorGuardar] = useState("");
  const consulta = {
    buscar: buscar.trim() || undefined,
    estado: estado || undefined,
    categoria_id: categoriaId.trim() || undefined,
    pagina,
  };
  const productos = useAdminProductos(consulta);
  const items = productos.data?.items ?? [];
  const crearProducto = useCrearProducto();
  const actualizarProducto = useActualizarProducto();
  const desactivarProducto = useDesactivarProducto();
  const subirImagenes = useSubirImagenes();
  const seleccionado = productos.data?.items.find(
    (producto) => producto.id === gestionarId,
  );
  const productoEnEdicion = productos.data?.items.find(
    (producto) => producto.id === editarId,
  ) ?? (productoCreadoParaEdicion?.id === editarId
    ? productoCreadoParaEdicion
    : undefined);

  const guardar = async (input: CrearProductoInput, archivos: File[]) => {
    setErrorGuardar("");
    try {
      if (editarId) {
        const actualizacion: ActualizarProductoInput = {
          codigo_producto: input.codigo_producto,
          nombre: input.nombre,
          descripcion: input.descripcion,
          precio: input.precio,
          categoria_id: input.categoria_id,
          estado: input.estado,
        };
        await actualizarProducto.mutateAsync({
          id: editarId,
          input: actualizacion,
        });
        if (archivos.length > 0) {
          await subirImagenes.mutateAsync({ id: editarId, archivos });
        }
        setEditarId(null);
        setProductoCreadoParaEdicion(null);
        return;
      }

      const productoCreado = await crearProducto.mutateAsync(input);
      if (archivos.length > 0) {
        try {
          await subirImagenes.mutateAsync({
            id: productoCreado.id,
            archivos,
          });
        } catch (error) {
          setProductoCreadoParaEdicion(productoCreado);
          setCrear(false);
          setEditarId(productoCreado.id);
          setErrorGuardar(
            `El producto se creó, pero no se pudieron subir las fotos. ${mensajeError(error)}`,
          );
          return;
        }
      }
      setCrear(false);
    } catch (error) {
      setErrorGuardar(mensajeError(error));
    }
  };

  const desactivar = (id: string, nombre: string) => {
    if (window.confirm(`¿Desactivar "${nombre}"?`)) {
      desactivarProducto.mutate(id);
    }
  };

  return (
    <section className="admin-productos-page content-width">
      <header className="page-heading admin-productos-heading">
        <div>
          <span className="eyebrow">ADMINISTRACIÓN</span>
          <h1>
            Productos<span className="heading-period">.</span>
          </h1>
          <p>Gestiona el catálogo, inventario e imágenes de la tienda.</p>
        </div>
        <div className="admin-productos-heading__acciones">
          <Link className="button button--secondary" to="/admin/pedidos">
            Ver pedidos
          </Link>
          <Button
            type="button"
            onClick={() => {
              setCrear((actual) => !actual);
              setEditarId(null);
            }}
          >
            {crear ? "Cerrar formulario" : "Crear producto"}
          </Button>
        </div>
      </header>

      {crear && (
        <ProductoForm
          pendiente={
            crearProducto.isPending ||
            actualizarProducto.isPending ||
            subirImagenes.isPending
          }
          error={
            errorGuardar ||
            (crearProducto.isError
              ? mensajeError(crearProducto.error)
              : undefined)
          }
          onGuardar={guardar}
          onCancelar={() => setCrear(false)}
        />
      )}
      {productoEnEdicion && (
        <ProductoForm
          key={productoEnEdicion.id}
          producto={productoEnEdicion}
          pendiente={
            actualizarProducto.isPending ||
            crearProducto.isPending ||
            subirImagenes.isPending
          }
          error={
            errorGuardar ||
            (actualizarProducto.isError
              ? mensajeError(actualizarProducto.error)
              : undefined) ||
            (subirImagenes.isError
              ? mensajeError(subirImagenes.error)
              : undefined)
          }
          onGuardar={guardar}
          onCancelar={() => setEditarId(null)}
        />
      )}

      <div className="admin-filtros">
        <label className="field">
          <span>Buscar</span>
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
        <label className="field">
          <span>Estado</span>
          <select
            value={estado}
            onChange={(event) => {
              setEstado(event.currentTarget.value as EstadoProducto | "");
              setPagina(1);
            }}
          >
            <option value="">Todos</option>
            <option value="ACTIVO">Activo</option>
            <option value="AGOTADO">Agotado</option>
            <option value="INACTIVO">Inactivo</option>
          </select>
        </label>
        <label className="field">
          <span>ID de categoría</span>
          <input
            value={categoriaId}
            placeholder="Filtrar por UUID"
            onChange={(event) => {
              setCategoriaId(event.currentTarget.value);
              setPagina(1);
            }}
          />
        </label>
      </div>

      {productos.isPending && (
        <div className="loading-state">Cargando productos…</div>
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
      {desactivarProducto.isError && (
        <p className="form-alert form-alert--error" role="alert">
          {mensajeError(desactivarProducto.error)}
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
                <article className="admin-producto" key={producto.id}>
                  <div className="admin-producto__imagen">
                    {imagen ? (
                      <img src={imagen.url_imagen} alt="" loading="lazy" />
                    ) : (
                      <span>R</span>
                    )}
                  </div>
                  <div className="admin-producto__info">
                    <span className="eyebrow">{producto.codigo_producto}</span>
                    <h2>{producto.nombre}</h2>
                    <p>
                      GTQ {Number(producto.precio).toFixed(2)} · Stock:{" "}
                      {producto.existencia} · {producto.estado}
                    </p>
                  </div>
                  <div className="admin-producto__acciones">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setEditarId(producto.id);
                        setCrear(false);
                      }}
                    >
                      Editar
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() =>
                        setGestionarId((actual) =>
                          actual === producto.id ? null : producto.id,
                        )
                      }
                    >
                      {gestionarId === producto.id ? "Cerrar gestión" : "Stock y fotos"}
                    </Button>
                    {producto.estado !== "INACTIVO" && (
                      <Button
                        type="button"
                        variant="quiet"
                        disabled={desactivarProducto.isPending}
                        onClick={() =>
                          desactivar(producto.id, producto.nombre)
                        }
                      >
                        Desactivar
                      </Button>
                    )}
                  </div>
                  {gestionarId === producto.id && (
                    <div className="admin-producto__gestion">
                      <StockAdmin producto={producto} />
                      <ImagenesAdmin producto={producto} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <nav className="catalogo-paginacion" aria-label="Paginación admin">
            <button
              type="button"
              className="button button--secondary"
              disabled={pagina <= 1 || productos.isFetching}
              onClick={() => setPagina((actual) => actual - 1)}
            >
              Anterior
            </button>
            <span>
              Página {productos.data.pagina} de {productos.data.total_paginas}
            </span>
            <button
              type="button"
              className="button button--secondary"
              disabled={
                pagina >= productos.data.total_paginas || productos.isFetching
              }
              onClick={() => setPagina((actual) => actual + 1)}
            >
              Siguiente
            </button>
          </nav>
        </>
      )}
      {productos.isSuccess && items.length === 0 && (
        <EstadoVacio
          titulo="Todavía no hay productos"
          accion={
            <Button
              type="button"
              onClick={() => {
                setCrear(true);
                setEditarId(null);
              }}
            >
              Crear producto
            </Button>
          }
        />
      )}

      {seleccionado && (
        <div className="admin-selection-note" aria-live="polite">
          Gestionando: {seleccionado.nombre}
        </div>
      )}
    </section>
  );
}
