import { Prisma } from '@prisma/client';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage.service';
import { CrearPedidoDto } from './dto/crear-pedido.dto';
import { PedidosService } from './pedidos.service';

describe('PedidosService', () => {
  it('guarda el departamento y municipio predeterminados sin alterar los demás datos', async () => {
    const productoId = 'f5f0f3ae-a8e3-4f69-9365-a989a9eb7c52';
    const datosPedido = {
      id: 'pedido-1',
      numero_pedido: 'A13B',
      estado: 'PENDIENTE',
      estado_pago: 'PENDIENTE',
      subtotal: new Prisma.Decimal(24),
      total: new Prisma.Decimal(24),
      fecha_creacion: new Date('2026-12-12T18:00:00.000Z'),
      token_seguimiento: 'f5f0f3ae-a8e3-4f69-9365-a989a9eb7c52',
      detalles_pedidos: [],
    };
    const crearPedido = jest.fn((args: { data: Record<string, unknown> }) => {
      void args;
      return Promise.resolve(datosPedido);
    });
    const tx = {
      productos: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: productoId,
            codigo_producto: 'PROD-1',
            nombre: 'Pan',
            precio: new Prisma.Decimal(12),
            existencia: 5,
          },
        ]),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUnique: jest.fn().mockResolvedValue({ existencia: 4 }),
        update: jest.fn(),
      },
      direcciones: { findFirst: jest.fn() },
      horarios_entrega: { findFirst: jest.fn() },
      pedidos: { create: crearPedido },
      movimientos_inventario: { create: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn(
        async (callback: (transaction: typeof tx) => Promise<unknown>) =>
          callback(tx),
      ),
    } as unknown as PrismaService;
    const notificaciones = {
      avisarPedidoNuevo: jest.fn().mockResolvedValue(undefined),
      avisarBoletaPedido: jest.fn().mockResolvedValue(undefined),
    } as unknown as NotificacionesService;
    const storage = {
      subirBoleta: jest.fn(),
      eliminar: jest.fn(),
    } as unknown as StorageService;
    const servicio = new PedidosService(prisma, notificaciones, storage);
    const dto = Object.assign(new CrearPedidoDto(), {
      nombre_cliente: 'Ana Cliente',
      correo_cliente: 'ana@example.com',
      departamento_entrega: 'Guatemala',
      municipio_entrega: 'Mixco',
      direccion_entrega: 'Zona 1, casa 4',
      telefono_entrega: '5555-1234',
      referencias_entrega: 'Portón azul',
      metodo_pago: 'EFECTIVO',
      observaciones: 'Llamar al llegar',
      items: [{ producto_id: productoId, cantidad: 2 }],
    });

    await servicio.crear(dto, null);

    expect(crearPedido).toHaveBeenCalledTimes(1);
    expect(crearPedido.mock.calls[0][0].data).toMatchObject({
      departamento_entrega: 'Jutiapa',
      municipio_entrega: 'Pasaco',
      direccion_entrega: 'Zona 1, casa 4',
      telefono_entrega: '5555-1234',
      referencias_entrega: 'Portón azul',
      metodo_pago: 'EFECTIVO',
      observaciones: 'Llamar al llegar',
      subtotal: new Prisma.Decimal(24),
      total: new Prisma.Decimal(24),
    });
  });

  it('guarda una boleta una sola vez en el pedido de su propietario', async () => {
    const pedidoId = '95e8a739-f3f8-4072-9dd4-2083cfe20a8c';
    const usuarioId = 'efcd4cec-3db5-454a-a885-0b65578e4ee1';
    const url = 'https://res.cloudinary.com/demo/image/upload/boleta.webp';
    const findFirst = jest.fn().mockResolvedValue({
      id: pedidoId,
      metodo_pago: 'TRANSFERENCIA',
      comprobante_url: null,
      comprobante_public_id: null,
    });
    const updateMany = jest.fn(
      (args: {
        where: Record<string, unknown>;
        data: Record<string, unknown>;
      }) => {
        void args;
        return Promise.resolve({ count: 1 });
      },
    );
    const prisma = {
      pedidos: { findFirst, updateMany },
    } as unknown as PrismaService;
    const storage = {
      subirBoleta: jest.fn().mockResolvedValue({
        url,
        path: `Boletas/boleta-${pedidoId}-unique`,
      }),
      urlTemporalBoleta: jest.fn().mockReturnValue(url),
      eliminar: jest.fn(),
    } as unknown as StorageService;
    const avisarBoletaPedido = jest.fn().mockResolvedValue(undefined);
    const notificaciones = {
      avisarBoletaPedido,
    } as unknown as NotificacionesService;
    const servicio = new PedidosService(prisma, notificaciones, storage);
    const usuario = { id: usuarioId } as never;
    const archivo = {
      mimetype: 'image/png',
      size: 12,
      buffer: Buffer.from('imagen'),
    } as Express.Multer.File;

    const resultado = await servicio.subirComprobante(
      pedidoId,
      usuario,
      undefined,
      archivo,
    );
    expect(resultado.comprobante_fecha).toBeInstanceOf(Date);

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: pedidoId, usuario_id: usuarioId },
      }),
    );
    const argumentoActualizacion = updateMany.mock.calls[0][0];
    expect(argumentoActualizacion.where).toMatchObject({
      id: pedidoId,
      usuario_id: usuarioId,
      metodo_pago: 'TRANSFERENCIA',
      comprobante_url: null,
      comprobante_public_id: null,
    });
    expect(argumentoActualizacion.data).toMatchObject({
      comprobante_url: url,
      comprobante_public_id: `Boletas/boleta-${pedidoId}-unique`,
    });
    expect(argumentoActualizacion.data.comprobante_fecha).toBeInstanceOf(Date);
    expect(avisarBoletaPedido).toHaveBeenCalledWith(pedidoId, url);
  });

  it('rechaza la boleta si el pedido no pertenece al usuario autenticado', async () => {
    const findFirst = jest.fn().mockResolvedValue(null);
    const subirBoleta = jest.fn();
    const prisma = {
      pedidos: { findFirst },
    } as unknown as PrismaService;
    const storage = {
      subirBoleta,
      eliminar: jest.fn(),
    } as unknown as StorageService;
    const servicio = new PedidosService(
      prisma,
      {} as NotificacionesService,
      storage,
    );

    await expect(
      servicio.subirComprobante(
        '95e8a739-f3f8-4072-9dd4-2083cfe20a8c',
        { id: 'efcd4cec-3db5-454a-a885-0b65578e4ee1' } as never,
        undefined,
        {} as Express.Multer.File,
      ),
    ).rejects.toThrow('Pedido no encontrado.');
    expect(subirBoleta).not.toHaveBeenCalled();
  });

  it('no permite cargar boletas a pedidos que no son transferencia', async () => {
    const findFirst = jest.fn().mockResolvedValue({
      id: '95e8a739-f3f8-4072-9dd4-2083cfe20a8c',
      metodo_pago: 'EFECTIVO',
      comprobante_url: null,
      comprobante_public_id: null,
    });
    const subirBoleta = jest.fn();
    const prisma = {
      pedidos: { findFirst },
    } as unknown as PrismaService;
    const storage = {
      subirBoleta,
      eliminar: jest.fn(),
    } as unknown as StorageService;
    const servicio = new PedidosService(
      prisma,
      {} as NotificacionesService,
      storage,
    );

    await expect(
      servicio.subirComprobante(
        '95e8a739-f3f8-4072-9dd4-2083cfe20a8c',
        { id: 'efcd4cec-3db5-454a-a885-0b65578e4ee1' } as never,
        undefined,
        {} as Express.Multer.File,
      ),
    ).rejects.toThrow('Solo los pedidos por transferencia admiten boleta.');
    expect(subirBoleta).not.toHaveBeenCalled();
  });

  it.each(['PENDIENTE', 'CANCELADO'] as const)(
    'actualiza el estado de pago a %s sin cambiar el estado del pedido',
    async (estadoPago) => {
      const pedidoId = '95e8a739-f3f8-4072-9dd4-2083cfe20a8c';
      const updateMany = jest.fn().mockResolvedValue({ count: 1 });
      const findUniqueOrThrow = jest.fn().mockResolvedValue({
        id: pedidoId,
        estado_pago: estadoPago,
      });
      const prisma = {
        pedidos: { updateMany, findUniqueOrThrow },
      } as unknown as PrismaService;
      const servicio = new PedidosService(
        prisma,
        {} as NotificacionesService,
        {} as StorageService,
      );

      await expect(
        servicio.actualizarEstadoPago(pedidoId, estadoPago),
      ).resolves.toEqual({ id: pedidoId, estado_pago: estadoPago });
      expect(updateMany).toHaveBeenCalledWith({
        where: { id: pedidoId },
        data: { estado_pago: estadoPago },
      });
    },
  );

  it('actualiza el estado del pedido y registra el cambio en su historial', async () => {
    const pedidoId = '95e8a739-f3f8-4072-9dd4-2083cfe20a8c';
    const usuarioId = 'efcd4cec-3db5-454a-a885-0b65578e4ee1';
    const update = jest.fn();
    const crearHistorial = jest.fn();
    const tx = {
      pedidos: {
        findUnique: jest.fn().mockResolvedValue({ estado: 'PENDIENTE' }),
        update,
      },
      historial_pedidos: { create: crearHistorial },
    };
    const prisma = {
      $transaction: jest.fn(
        async (callback: (transaction: typeof tx) => Promise<unknown>) =>
          callback(tx),
      ),
    } as unknown as PrismaService;
    const servicio = new PedidosService(
      prisma,
      {} as NotificacionesService,
      {} as StorageService,
    );

    await expect(
      servicio.actualizarEstadoPedido(pedidoId, 'PREPARANDO', usuarioId),
    ).resolves.toEqual({ id: pedidoId, estado: 'PREPARANDO' });
    expect(update).toHaveBeenCalledWith({
      where: { id: pedidoId },
      data: { estado: 'PREPARANDO' },
    });
    expect(crearHistorial).toHaveBeenCalledWith({
      data: {
        pedido_id: pedidoId,
        estado_anterior: 'PENDIENTE',
        estado_nuevo: 'PREPARANDO',
        usuario_responsable_id: usuarioId,
      },
    });
  });

  it('limita a tres las direcciones guardadas por usuario', async () => {
    const crear = jest.fn();
    const tx = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'usuario-1' }]),
      direcciones: {
        count: jest.fn().mockResolvedValue(3),
        create: crear,
      },
    };
    const prisma = {
      $transaction: jest.fn(
        async (callback: (transaction: typeof tx) => Promise<unknown>) =>
          callback(tx),
      ),
    } as unknown as PrismaService;
    const servicio = new PedidosService(
      prisma,
      {} as NotificacionesService,
      {} as StorageService,
    );

    await expect(
      servicio.guardarDireccion('efcd4cec-3db5-454a-a885-0b65578e4ee1', {
        direccion_completa: 'Zona 1',
        telefono_contacto: '55551234',
      }),
    ).rejects.toThrow('Solo puedes guardar un máximo de 3 direcciones.');
    expect(crear).not.toHaveBeenCalled();
  });

  it('elimina solo una dirección propia y conserva el historial del pedido', async () => {
    const usuarioId = 'efcd4cec-3db5-454a-a885-0b65578e4ee1';
    const direccionId = '95e8a739-f3f8-4072-9dd4-2083cfe20a8c';
    const findFirst = jest.fn().mockResolvedValue({ id: direccionId });
    const desvincularPedidos = jest.fn().mockResolvedValue({ count: 1 });
    const eliminar = jest.fn();
    const tx = {
      direcciones: { findFirst, delete: eliminar },
      pedidos: { updateMany: desvincularPedidos },
    };
    const prisma = {
      $transaction: jest.fn(
        async (callback: (transaction: typeof tx) => Promise<unknown>) =>
          callback(tx),
      ),
    } as unknown as PrismaService;
    const servicio = new PedidosService(
      prisma,
      {} as NotificacionesService,
      {} as StorageService,
    );

    await expect(
      servicio.eliminarDireccion(usuarioId, direccionId),
    ).resolves.toEqual({ mensaje: 'Dirección eliminada.' });

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: direccionId, usuario_id: usuarioId },
      }),
    );
    expect(desvincularPedidos).toHaveBeenCalledWith({
      where: { direccion_id: direccionId, usuario_id: usuarioId },
      data: { direccion_id: null },
    });
    expect(eliminar).toHaveBeenCalledWith({ where: { id: direccionId } });
  });
});
