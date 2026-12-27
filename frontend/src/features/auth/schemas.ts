import { z } from "zod";

export const loginSchema = z.object({
  correo: z.string().trim().email("Escribe un correo válido.").max(255),
  password: z.string().min(1, "Escribe tu contraseña."),
});

export const registerSchema = z.object({
  nombre: z.string().trim().min(1, "Escribe tu nombre.").max(160),
  correo: z.string().trim().email("Escribe un correo válido.").max(255),
  password: z.string().min(8, "Usa al menos 8 caracteres.").max(128),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
