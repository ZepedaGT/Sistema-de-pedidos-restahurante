import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { MulterError } from 'multer';
import type { Request, Response } from 'express';
import { CodigoError } from './codigos-error';
import type { DetalleErrorCampo, RespuestaError } from './respuesta-error';

type CuerpoHttp = {
  codigo?: CodigoError;
  mensaje?: unknown;
  message?: unknown;
  detalles?: DetalleErrorCampo[];
};

@Catch()
export class FiltroExcepciones {
  private readonly logger = new Logger(FiltroExcepciones.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request & { requestId?: string }>();
    const response = ctx.getResponse<Response>();
    const requestId =
      request.requestId ??
      response.getHeader('X-Request-Id')?.toString() ??
      'sin-request-id';
    const ruta = request.originalUrl || request.url || '';

    let status = 500;
    let codigo = CodigoError.ERROR_INTERNO;
    let mensaje = 'Ocurrió un error. Intenta de nuevo.';
    let detalles: DetalleErrorCampo[] | undefined;

    if (error instanceof ThrottlerException) {
      status = 429;
      codigo = CodigoError.DEMASIADAS_PETICIONES;
      mensaje = 'Demasiados intentos. Espera un momento y vuelve a probar.';
    } else if (error instanceof MulterError) {
      status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      codigo =
        status === 413
          ? CodigoError.ARCHIVO_DEMASIADO_GRANDE
          : CodigoError.VALIDACION;
      mensaje =
        status === 413
          ? 'El archivo es demasiado pesado.'
          : 'Los datos enviados no son válidos.';
    } else if (error instanceof HttpException) {
      status = error.getStatus();
      const respuesta = error.getResponse();
      const cuerpo =
        typeof respuesta === 'string'
          ? { message: respuesta }
          : (respuesta as CuerpoHttp);
      codigo = this.codigoHttp(status, cuerpo.codigo);
      const mensajeCandidato =
        typeof cuerpo.mensaje === 'string'
          ? cuerpo.mensaje
          : typeof cuerpo.message === 'string'
            ? cuerpo.message
            : undefined;
      mensaje =
        mensajeCandidato ??
        this.mensajePorEstado(status);
      detalles = Array.isArray(cuerpo.detalles) ? cuerpo.detalles : undefined;
    } else if (this.esErrorPrisma(error)) {
      const code =
        typeof (error as { code?: unknown }).code === 'string'
          ? (error as { code: string }).code
          : '';
      if (code === 'P2002') {
        status = 409;
        codigo = CodigoError.CONFLICTO;
        mensaje = 'Ya existe un registro con esos datos.';
      } else if (code === 'P2003') {
        status = 400;
        codigo = CodigoError.VALIDACION;
        mensaje = 'Uno de los datos relacionados no existe.';
      } else if (code === 'P2025') {
        status = 404;
        codigo = CodigoError.NO_ENCONTRADO;
        mensaje = 'No se encontró lo solicitado.';
      } else if (code === 'P2034') {
        status = 409;
        codigo = CodigoError.CONFLICTO;
        mensaje = 'Hubo un conflicto al procesar la solicitud. Intenta de nuevo.';
      } else if (['P1001', 'P1002', 'P1008', 'P1017'].includes(code)) {
        status = 503;
        codigo = CodigoError.SERVICIO_NO_DISPONIBLE;
        mensaje = 'El servicio no está disponible en este momento.';
      } else {
        status = 500;
        codigo = CodigoError.ERROR_INTERNO;
        mensaje = 'Ocurrió un error. Intenta de nuevo.';
      }
    }

    if (status >= 500) {
      this.logger.error(
        `Error HTTP ${status} requestId=${requestId}`,
        error instanceof Error ? error.stack : undefined,
      );
    } else {
      this.logger.warn(
        `HTTP ${request.method} ${ruta} status=${status} codigo=${codigo}`,
      );
    }

    const cuerpo: RespuestaError = {
      statusCode: status,
      codigo,
      mensaje,
      ...(detalles?.length ? { detalles } : {}),
      ruta,
      requestId,
      fecha: new Date().toISOString(),
    };
    response.status(status).json(cuerpo);
  }

  private esErrorPrisma(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const nombre = error.constructor?.name ?? '';
    const code = (error as { code?: unknown }).code;
    return (
      nombre.startsWith('Prisma') ||
      nombre === 'PrismaClientInitializationError' ||
      (typeof code === 'string' && /^P\d{4}$/.test(code))
    );
  }

  private codigoHttp(
    status: number,
    codigoExplicito?: CodigoError,
  ): CodigoError {
    if (codigoExplicito) return codigoExplicito;
    if (status === HttpStatus.UNAUTHORIZED) return CodigoError.NO_AUTENTICADO;
    if (status === HttpStatus.FORBIDDEN) return CodigoError.SIN_PERMISOS;
    if (status === HttpStatus.NOT_FOUND) return CodigoError.NO_ENCONTRADO;
    if (status === HttpStatus.CONFLICT) return CodigoError.CONFLICTO;
    if (status === HttpStatus.TOO_MANY_REQUESTS)
      return CodigoError.DEMASIADAS_PETICIONES;
    if (status === HttpStatus.BAD_REQUEST) return CodigoError.VALIDACION;
    if (status === HttpStatus.SERVICE_UNAVAILABLE)
      return CodigoError.SERVICIO_NO_DISPONIBLE;
    return CodigoError.ERROR_INTERNO;
  }

  private mensajePorEstado(status: number): string {
    if (status === 401) return 'Tu sesión expiró o no es válida.';
    if (status === 403) return 'No tienes permisos para realizar esta acción.';
    if (status === 404) return 'No se encontró lo solicitado.';
    if (status === 409) return 'Ya existe un registro con esos datos.';
    if (status === 429)
      return 'Demasiados intentos. Espera un momento y vuelve a probar.';
    if (status === 503)
      return 'El servicio no está disponible en este momento.';
    if (status >= 500) return 'Ocurrió un error. Intenta de nuevo.';
    return 'Los datos enviados no son válidos.';
  }
}
