import {
  ArgumentsHost,
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { MulterError } from 'multer';
import { FiltroExcepciones } from './filtro-excepciones';
import { CodigoError } from './codigos-error';

describe('FiltroExcepciones', () => {
  let filtro: FiltroExcepciones;
  let estado: number;
  let cuerpo: Record<string, unknown>;

  beforeEach(() => {
    filtro = new FiltroExcepciones();
    estado = 200;
    cuerpo = {};
  });

  function capturar(error: unknown, requestId = '11111111-1111-4111-8111-111111111111') {
    const request = {
      requestId,
      method: 'GET',
      url: '/api/productos',
      originalUrl: '/api/productos',
    };
    const response = {
      getHeader: () => requestId,
      status: (valor: number) => {
        estado = valor;
        return {
          json: (valorCuerpo: Record<string, unknown>) => {
            cuerpo = valorCuerpo;
          },
        };
      },
    };
    const host = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    } as ArgumentsHost;
    filtro.catch(error, host);
  }

  it('devuelve forma única para errores HTTP', () => {
    capturar(new ForbiddenException('Sin permiso'));
    expect(estado).toBe(403);
    expect(cuerpo).toMatchObject({
      statusCode: 403,
      codigo: CodigoError.SIN_PERMISOS,
      mensaje: 'Sin permiso',
      requestId: '11111111-1111-4111-8111-111111111111',
    });
  });

  it('mapea validación con detalles', () => {
    capturar(
      new BadRequestException({
        codigo: CodigoError.VALIDACION,
        mensaje: 'Revisa los datos enviados.',
        detalles: [{ campo: 'codigo_producto', mensaje: 'es obligatorio' }],
      }),
    );
    expect(estado).toBe(400);
    expect(cuerpo.detalles).toEqual([
      { campo: 'codigo_producto', mensaje: 'es obligatorio' },
    ]);
  });

  it('mapea errores Prisma conocidos', () => {
    const error = Object.assign(new Error('detalle interno'), { code: 'P2002' });
    capturar(error);
    expect(estado).toBe(409);
    expect(cuerpo.codigo).toBe(CodigoError.CONFLICTO);
  });

  it('oculta detalles de un error desconocido', () => {
    capturar(new Error('credenciales/database/sql secreto'));
    expect(estado).toBe(500);
    expect(cuerpo).toMatchObject({
      codigo: CodigoError.ERROR_INTERNO,
      mensaje: 'Ocurrió un error. Intenta de nuevo.',
    });
    expect(JSON.stringify(cuerpo)).not.toContain('secreto');
  });

  it('mapea Multer y Throttler', () => {
    capturar(new MulterError('LIMIT_FILE_SIZE'));
    expect(estado).toBe(413);
    expect(cuerpo.codigo).toBe(CodigoError.ARCHIVO_DEMASIADO_GRANDE);

    capturar(new ThrottlerException());
    expect(estado).toBe(429);
    expect(cuerpo.codigo).toBe(CodigoError.DEMASIADAS_PETICIONES);
  });

  it('propaga el requestId', () => {
    capturar(new UnauthorizedException('Credenciales inválidas.'), '22222222-2222-4222-8222-222222222222');
    expect(cuerpo.requestId).toBe('22222222-2222-4222-8222-222222222222');
  });
});
