import { z } from "zod";

export const checkoutSchema = z.object({
  nombre_cliente: z
    .union([z.string().trim().min(2, "Escribe tu nombre completo.").max(160), z.literal("")])
    .transform((valor) => valor === "" ? undefined : valor)
    .optional(),
  correo_cliente: z
    .union([z.string().trim().email("Escribe un correo válido.").max(255), z.literal("")])
    .transform((valor) => valor === "" ? undefined : valor)
    .optional(),
  direccion_entrega: z
    .union([z.string().trim().min(1, "Escribe la dirección de entrega."), z.literal("")])
    .transform((valor) => valor === "" ? undefined : valor)
    .optional(),
  telefono_entrega: z
    .union([
      z
        .string()
        .trim()
        .regex(/^(?=(?:\D*\d){8,20}\D*$)[0-9+\-\s]{8,30}$/, "Escribe un teléfono válido."),
      z.literal(""),
    ])
    .transform((valor) => valor === "" ? undefined : valor)
    .optional(),
  referencias_entrega: z
    .union([z.string().trim().max(255), z.literal("")])
    .transform((valor) => valor === "" ? undefined : valor)
    .optional(),
  metodo_pago: z.enum(["EFECTIVO", "TRANSFERENCIA"]),
});

export type CheckoutValues = z.infer<typeof checkoutSchema>;
