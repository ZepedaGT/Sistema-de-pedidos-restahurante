import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import type {
  CrearProductoInput,
  EstadoProducto,
  Producto,
} from "../../types/productos";

type ValoresProducto = {
  codigo_producto: string;
  nombre: string;
  descripcion: string;
  precio: string;
  existencia: string;
  categoria_id: string;
  estado: EstadoProducto;
};

interface ProductoFormProps {
  producto?: Producto;
  pendiente: boolean;
  error?: string;
  onGuardar: (input: CrearProductoInput, archivos: File[]) => void;
  onCancelar: () => void;
}

const MAX_IMAGENES = 8;
const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

export function ProductoForm({
  producto,
  pendiente,
  error,
  onGuardar,
  onCancelar,
}: ProductoFormProps) {
  const [valores, setValores] = useState<ValoresProducto>({
    codigo_producto: producto?.codigo_producto ?? "",
    nombre: producto?.nombre ?? "",
    descripcion: producto?.descripcion ?? "",
    precio: producto ? String(producto.precio) : "",
    existencia: producto ? String(producto.existencia) : "0",
    categoria_id: producto?.categoria_id ?? "",
    estado: producto?.estado ?? "ACTIVO",
  });
  const [archivos, setArchivos] = useState<File[]>([]);
  const [errorArchivos, setErrorArchivos] = useState("");
  const imagenesDisponibles = Math.max(
    0,
    MAX_IMAGENES - (producto?.imagenes_productos.length ?? 0),
  );

  const actualizar = (campo: keyof ValoresProducto, valor: string) =>
    setValores((actuales) => ({ ...actuales, [campo]: valor }));

  const seleccionarArchivos = (event: ChangeEvent<HTMLInputElement>) => {
    const seleccion = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    setErrorArchivos("");

    if (seleccion.length > imagenesDisponibles) {
      setArchivos([]);
      setErrorArchivos(
        `Puedes agregar hasta ${imagenesDisponibles} imagen(es) más a este producto.`,
      );
      return;
    }

    const invalido = seleccion.find(
      (archivo) =>
        !TIPOS_PERMITIDOS.includes(archivo.type) || archivo.size > MAX_BYTES,
    );
    if (invalido) {
      setArchivos([]);
      setErrorArchivos(
        "Usa imágenes JPG, PNG o WEBP de máximo 5 MB cada una.",
      );
      return;
    }

    setArchivos(seleccion);
  };

  const enviar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (errorArchivos) return;
    const base: CrearProductoInput = {
      codigo_producto: valores.codigo_producto.trim(),
      nombre: valores.nombre.trim(),
      descripcion: valores.descripcion.trim(),
      precio: Number(valores.precio),
      categoria_id: valores.categoria_id.trim() || null,
    };

    if (producto) {
      const actualizacion: CrearProductoInput = {
        ...base,
        estado: valores.estado,
      };
      onGuardar(actualizacion, archivos);
      return;
    }

    onGuardar({ ...base, existencia: Number(valores.existencia) }, archivos);
  };

  return (
    <form className="producto-form" onSubmit={enviar}>
      <div className="producto-form__encabezado">
        <div>
          <span className="eyebrow">
            {producto ? "EDICIÓN" : "NUEVO PRODUCTO"}
          </span>
          <h2>{producto ? "Editar producto" : "Crear producto"}</h2>
        </div>
        <button
          type="button"
          className="text-button"
          onClick={onCancelar}
          aria-label="Cerrar formulario"
        >
          Cerrar
        </button>
      </div>

      <div className="producto-form__grid">
        <label className="field">
          <span>Código</span>
          <input
            required
            maxLength={80}
            value={valores.codigo_producto}
            onChange={(event) =>
              actualizar("codigo_producto", event.currentTarget.value)
            }
          />
        </label>
        <label className="field">
          <span>Nombre</span>
          <input
            required
            maxLength={180}
            value={valores.nombre}
            onChange={(event) => actualizar("nombre", event.currentTarget.value)}
          />
        </label>
        <label className="field">
          <span>Precio (GTQ)</span>
          <input
            required
            type="number"
            min="0"
            max="9999999999"
            step="0.01"
            value={valores.precio}
            onChange={(event) => actualizar("precio", event.currentTarget.value)}
          />
        </label>
        <label className="field">
          <span>ID de categoría (opcional)</span>
          <input
            value={valores.categoria_id}
            onChange={(event) =>
              actualizar("categoria_id", event.currentTarget.value)
            }
          />
        </label>
        {!producto ? (
          <label className="field">
            <span>Existencia inicial</span>
            <input
              type="number"
              min="0"
              step="1"
              value={valores.existencia}
              onChange={(event) =>
                actualizar("existencia", event.currentTarget.value)
              }
            />
          </label>
        ) : (
          <label className="field">
            <span>Estado</span>
            <select
              value={valores.estado}
              onChange={(event) =>
                actualizar("estado", event.currentTarget.value)
              }
            >
              <option value="ACTIVO">Activo</option>
              <option value="AGOTADO">Agotado</option>
              <option value="INACTIVO">Inactivo</option>
            </select>
          </label>
        )}
        <label className="field producto-form__descripcion">
          <span>Descripción</span>
          <textarea
            maxLength={2000}
            rows={3}
            value={valores.descripcion}
            onChange={(event) =>
              actualizar("descripcion", event.currentTarget.value)
            }
          />
        </label>
        <label className="field producto-form__imagenes">
          <span>
            Fotos del producto ({imagenesDisponibles} espacio(s) disponible(s))
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={imagenesDisponibles === 0 || pendiente}
            onChange={seleccionarArchivos}
          />
          <small>JPG, PNG o WEBP · máximo 5 MB por imagen</small>
          {archivos.length > 0 && (
            <small>
              Seleccionadas: {archivos.map((archivo) => archivo.name).join(", ")}
            </small>
          )}
        </label>
      </div>

      {(error || errorArchivos) && (
        <p className="form-alert form-alert--error" role="alert">
          {errorArchivos || error}
        </p>
      )}
      <div className="producto-form__acciones">
        <Button type="submit" disabled={pendiente || Boolean(errorArchivos)}>
          {pendiente ? "Guardando…" : producto ? "Guardar cambios" : "Crear"}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancelar}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
