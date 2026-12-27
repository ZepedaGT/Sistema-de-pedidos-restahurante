import { z } from "zod";

export const productoSchema = z.object({
  codigo_producto: z.string().trim().min(1).max(80),
  nombre: z.string().trim().min(1).max(180),
  descripcion: z.string().trim().max(2000),
  precio: z
    .string()
    .trim()
    .refine((valor) => valor !== "", "Escribe el precio.")
    .refine((valor) => Number(valor) >= 0 && Number(valor) <= 9999999999, "El precio no es válido."),
  categoria_id: z.string().trim(),
  estado: z.enum(["ACTIVO", "AGOTADO", "INACTIVO"]).optional(),
});

export type ProductoValues = z.infer<typeof productoSchema>;
