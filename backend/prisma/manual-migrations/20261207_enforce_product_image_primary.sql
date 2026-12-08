BEGIN;

WITH imagenes_ordenadas AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY producto_id
      ORDER BY es_imagen_principal DESC, orden_visualizacion ASC, fecha_creacion ASC, id ASC
    ) AS posicion
  FROM public.imagenes_productos
)
UPDATE public.imagenes_productos AS imagen
SET
  es_imagen_principal = (ordenadas.posicion = 1),
  orden_visualizacion = (ordenadas.posicion - 1)::integer
FROM imagenes_ordenadas AS ordenadas
WHERE imagen.id = ordenadas.id;

CREATE UNIQUE INDEX IF NOT EXISTS uq_imagenes_producto_principal
  ON public.imagenes_productos (producto_id)
  WHERE es_imagen_principal;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_imagenes_producto_orden'
      AND conrelid = 'public.imagenes_productos'::regclass
  ) THEN
    ALTER TABLE public.imagenes_productos
      ADD CONSTRAINT uq_imagenes_producto_orden
      UNIQUE (producto_id, orden_visualizacion)
      DEFERRABLE INITIALLY DEFERRED;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.validar_posiciones_imagenes_producto(
  producto_afectado UUID
)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM 1
  FROM public.productos
  WHERE id = producto_afectado
  FOR UPDATE;

  IF EXISTS (
    SELECT 1
    FROM public.imagenes_productos
    WHERE producto_id = producto_afectado
    GROUP BY producto_id
    HAVING COUNT(*) FILTER (WHERE es_imagen_principal) <> 1
  ) THEN
    RAISE EXCEPTION 'Un producto con imágenes debe tener exactamente una imagen principal.'
      USING ERRCODE = '23514';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.validar_imagen_principal_producto()
RETURNS trigger
LANGUAGE plpgsql
AS $trigger$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.validar_posiciones_imagenes_producto(OLD.producto_id);
  ELSIF TG_OP = 'INSERT' THEN
    PERFORM public.validar_posiciones_imagenes_producto(NEW.producto_id);
  ELSE
    PERFORM public.validar_posiciones_imagenes_producto(NEW.producto_id);
    IF OLD.producto_id IS DISTINCT FROM NEW.producto_id THEN
      PERFORM public.validar_posiciones_imagenes_producto(OLD.producto_id);
    END IF;
  END IF;

  RETURN NULL;
END;
$trigger$;

DROP TRIGGER IF EXISTS validar_imagen_principal_producto
  ON public.imagenes_productos;

CREATE CONSTRAINT TRIGGER validar_imagen_principal_producto
AFTER INSERT OR UPDATE OR DELETE ON public.imagenes_productos
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION public.validar_imagen_principal_producto();

COMMIT;
