import { useState, type ChangeEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "../../components/ui/Button";
import type {
  CrearProductoInput,
  EstadoProducto,
  Producto,
} from "../../types/productos";
import { productoSchema, type ProductoValues } from "./schemas";

const MAX_IMAGENES = 8;
const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

interface ProductoFormProps {
  producto?: Producto;
  pendiente: boolean;
  error?: string;
  onGuardar: (
    input: CrearProductoInput,
    archivos: File[],
  ) => void | Promise<void>;
  onCancelar: () => void;
}

export function ProductoForm({
  producto,
  pendiente,
  error,
  onGuardar,
  onCancelar,
}: ProductoFormProps) {
  const [archivos, setArchivos] = useState<File[]>([]);
  const [errorArchivos, setErrorArchivos] = useState("");
  const imagenesDisponibles = Math.max(
    0,
    MAX_IMAGENES - (producto?.imagenes_productos.length ?? 0),
  );
  const form = useForm<ProductoValues>({
    resolver: zodResolver(productoSchema),
    defaultValues: {
      codigo_producto: producto?.codigo_producto ?? "",
      nombre: producto?.nombre ?? "",
      descripcion: producto?.descripcion ?? "",
      precio: producto ? String(producto.precio) : "",
      categoria_id: producto?.categoria_id ?? "",
      estado: producto?.estado ?? "ACTIVO",
    },
  });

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
      setErrorArchivos("Usa imágenes JPG, PNG o WEBP de máximo 5 MB cada una.");
      return;
    }
    setArchivos(seleccion);
  };

  const enviar = form.handleSubmit(async (values) => {
    if (errorArchivos) return;
    const base: CrearProductoInput = {
      codigo_producto: values.codigo_producto.trim(),
      nombre: values.nombre.trim(),
      descripcion: values.descripcion.trim(),
      precio: Number(values.precio),
      categoria_id: values.categoria_id.trim() || null,
    };
    await onGuardar(
      producto
        ? { ...base, estado: values.estado as EstadoProducto }
        : base,
      archivos,
    );
  });

  return (
    <form className="producto-form" onSubmit={enviar}>
      <div className="producto-form__encabezado">
        <div>
          <span className="eyebrow">
            {producto ? "EDICIÓN" : "NUEVO PRODUCTO"}
          </span>
          <h2>{producto ? "Editar producto" : "Crear producto"}</h2>
        </div>
        <button type="button" className="text-button" onClick={onCancelar}>
          Cerrar
        </button>
      </div>

      <div className="producto-form__grid">
        {([
          ["codigo_producto", "Código"],
          ["nombre", "Nombre"],
        ] as const).map(([campo, etiqueta]) => (
          <label className="field" key={campo}>
            <span>{etiqueta}</span>
            <input
              {...form.register(campo)}
              aria-invalid={Boolean(form.formState.errors[campo])}
              aria-describedby={`${campo}-error`}
              maxLength={campo === "codigo_producto" ? 80 : 180}
            />
            {form.formState.errors[campo] && (
              <small id={`${campo}-error`} role="alert">
                {form.formState.errors[campo]?.message}
              </small>
            )}
          </label>
        ))}

        <label className="field">
          <span>Precio (GTQ)</span>
          <input
            {...form.register("precio")}
            type="number"
            min="0"
            max="9999999999"
            step="0.01"
            aria-invalid={Boolean(form.formState.errors.precio)}
            aria-describedby="precio-error"
          />
          {form.formState.errors.precio && (
            <small id="precio-error" role="alert">
              {form.formState.errors.precio.message}
            </small>
          )}
        </label>

        <label className="field">
          <span>ID de categoría (opcional)</span>
          <input {...form.register("categoria_id")} />
        </label>

        {producto && (
          <label className="field">
            <span>Estado</span>
            <select {...form.register("estado")}>
              <option value="ACTIVO">Activo</option>
              <option value="AGOTADO">Agotado</option>
              <option value="INACTIVO">Inactivo</option>
            </select>
          </label>
        )}
        {!producto && (
          <p className="producto-form__nota">
            Podrás gestionar sus fotografías después de crearlo.
          </p>
        )}

        <label className="field producto-form__descripcion">
          <span>Descripción</span>
          <textarea
            {...form.register("descripcion")}
            maxLength={2000}
            rows={3}
            aria-invalid={Boolean(form.formState.errors.descripcion)}
            aria-describedby="descripcion-error"
          />
          {form.formState.errors.descripcion && (
            <small id="descripcion-error" role="alert">
              {form.formState.errors.descripcion.message}
            </small>
          )}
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
            <small>Seleccionadas: {archivos.map((a) => a.name).join(", ")}</small>
          )}
        </label>
      </div>

      {(error || errorArchivos) && (
        <p className="form-alert form-alert--error" role="alert">
          {errorArchivos || error}
        </p>
      )}
      <div className="producto-form__acciones">
        <Button
          type="submit"
          disabled={pendiente || form.formState.isSubmitting || Boolean(errorArchivos)}
        >
          {pendiente || form.formState.isSubmitting
            ? "Guardando…"
            : producto
              ? "Guardar cambios"
              : "Crear"}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancelar}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
