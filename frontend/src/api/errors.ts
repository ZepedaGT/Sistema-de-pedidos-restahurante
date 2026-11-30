import { isAxiosError } from "axios";

// Mensajes por defecto según el código HTTP.
const MENSAJES_POR_ESTADO: Record<number, string> = {
  400: "Los datos enviados no son válidos. Revísalos e intenta de nuevo.",
  401: "Tu sesión expiró o no es válida. Inicia sesión de nuevo.",
  403: "No tienes permisos para realizar esta acción.",
  404: "No se encontró lo que buscas.",
  409: "Ya existe un registro con esos datos.",
  413: "El archivo es demasiado pesado.",
  422: "No se pudo procesar la información enviada.",
  429: "Demasiados intentos. Espera un momento y vuelve a probar.",
  500: "Error del servidor. Intenta de nuevo en unos minutos.",
  502: "El servidor no está disponible. Intenta de nuevo en unos minutos.",
  503: "El servicio no está disponible en este momento.",
};

const MENSAJE_RED =
  "No se pudo conectar. Verifica tu conexión e intenta de nuevo.";
const MENSAJE_GENERICO =
  "No fue posible completar la solicitud. Intenta de nuevo.";

export interface ErrorApp {
  estado: number | null; // null = sin respuesta (red caída, CORS, timeout)
  mensaje: string;
}

export interface OpcionesError {
  // Sobrescribe el mensaje de un código en un caso puntual.
  porEstado?: Partial<Record<number, string>>;
  // Si es true, usa el mensaje en español que manda el backend cuando existe.
  usarMensajeBackend?: boolean;
}

export function normalizarError(
  error: unknown,
  opciones: OpcionesError = {},
): ErrorApp {
  if (!isAxiosError<{ message?: unknown }>(error)) {
    return { estado: null, mensaje: MENSAJE_GENERICO };
  }

  const estado = error.response?.status ?? null;
  if (estado === null) return { estado, mensaje: MENSAJE_RED };

  const personalizado = opciones.porEstado?.[estado];
  if (personalizado) return { estado, mensaje: personalizado };

  if (opciones.usarMensajeBackend) {
    const msg = error.response?.data?.message;
    if (Array.isArray(msg) && msg.every((item) => typeof item === "string")) {
      const mensaje = msg.join(" · ");
      if (mensaje.trim()) return { estado, mensaje };
    }
    if (typeof msg === "string" && msg.trim()) {
      return { estado, mensaje: msg };
    }
  }

  return { estado, mensaje: MENSAJES_POR_ESTADO[estado] ?? MENSAJE_GENERICO };
}

// Atajo para los componentes: devuelve solo el texto.
export const mensajeError = (error: unknown, opciones?: OpcionesError) =>
  normalizarError(error, opciones).mensaje;

// Presets por pantalla, definidos una sola vez.
export const ERRORES_LOGIN: OpcionesError = {
  porEstado: { 401: "Correo o contraseña incorrectos." },
};
export const ERRORES_REGISTRO: OpcionesError = {
  porEstado: { 409: "Ya existe una cuenta con ese correo." },
};
// Paneles de admin: muestran los mensajes del backend (validaciones, stock insuficiente...).
export const ERRORES_ADMIN: OpcionesError = { usarMensajeBackend: true };