import { CodigoError } from './codigos-error';

export interface DetalleErrorCampo {
  campo: string;
  mensaje: string;
}

export interface RespuestaError {
  statusCode: number;
  codigo: CodigoError;
  mensaje: string;
  detalles?: DetalleErrorCampo[];
  ruta: string;
  requestId: string;
  fecha: string;
}
