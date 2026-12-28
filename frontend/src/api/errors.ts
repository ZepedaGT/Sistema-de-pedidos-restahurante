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
  estado: number | null;
  codigo: string | null;
  mensaje: string;
  detalles: Array<{ campo: string; mensaje: string }>;
  requestId: string | null;
  esRed: boolean;
  esSesion: boolean;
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
    return {
      estado: null,
      codigo: null,
      mensaje: MENSAJE_GENERICO,
      detalles: [],
      requestId: null,
      esRed: false,
      esSesion: false,
    };
  }

  const estado = error.response?.status ?? null;
  if (estado === null) {
    return {
      estado: null,
      codigo: "SIN_CONEXION",
      mensaje: MENSAJE_RED,
      detalles: [],
      requestId: null,
      esRed: true,
      esSesion: false,
    };
  }

  const data = error.response?.data as
    | {
        codigo?: unknown;
        mensaje?: unknown;
        message?: unknown;
        detalles?: unknown;
        requestId?: unknown;
      }
    | undefined;
  const detalles = Array.isArray(data?.detalles)
    ? data.detalles.filter(
        (detalle): detalle is { campo: string; mensaje: string } =>
          typeof detalle === "object" &&
          detalle !== null &&
          typeof (detalle as { campo?: unknown }).campo === "string" &&
          typeof (detalle as { mensaje?: unknown }).mensaje === "string",
      )
    : [];
  const requestId =
    typeof data?.requestId === "string" ? data.requestId : null;
  const codigo =
    typeof data?.codigo === "string" ? data.codigo : null;

  const personalizado = opciones.porEstado?.[estado];
  if (personalizado) {
    return {
      estado,
      codigo,
      mensaje: personalizado,
      detalles,
      requestId,
      esRed: false,
      esSesion: estado === 401,
    };
  }

  if (opciones.usarMensajeBackend) {
    if (typeof data?.mensaje === "string" && data.mensaje.trim()) {
      return {
        estado,
        codigo,
        mensaje: data.mensaje,
        detalles,
        requestId,
        esRed: false,
        esSesion: estado === 401,
      };
    }
    const msg = data?.message;
    if (Array.isArray(msg) && msg.every((item) => typeof item === "string")) {
      const mensaje = msg.join(" · ");
      if (mensaje.trim()) {
        return {
          estado,
          codigo,
          mensaje,
          detalles,
          requestId,
          esRed: false,
          esSesion: estado === 401,
        };
      }
    }
    if (typeof msg === "string" && msg.trim()) {
      return {
        estado,
        codigo,
        mensaje: msg,
        detalles,
        requestId,
        esRed: false,
        esSesion: estado === 401,
      };
    }
  }

  return {
    estado,
    codigo,
    mensaje:
      estado === 401
        ? "Tu sesión expiró o no es válida."
        : MENSAJES_POR_ESTADO[estado] ?? MENSAJE_GENERICO,
    detalles,
    requestId,
    esRed: false,
    esSesion: estado === 401,
  };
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

export function erroresPorCampo(error: unknown): Record<string, string> {
  return normalizarError(error).detalles.reduce<Record<string, string>>(
    (resultado, detalle) => {
      resultado[detalle.campo] = detalle.mensaje;
      return resultado;
    },
    {},
  );
}