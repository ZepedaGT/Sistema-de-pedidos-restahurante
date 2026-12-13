import { Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { CanalNotificacion } from './canal-notificacion';
import { NotificacionesService } from './notificaciones.service';
import { TelegramCanal } from './telegram.canal';

const pedidoEjemplo = {
  id: 'pedido-1',
  numero_pedido: 'A13B',
  fecha_creacion: new Date('2026-12-12T18:00:00.000Z'),
  nombre_cliente: 'Ana Cliente',
  telefono_entrega: '5555-1234',
  departamento_entrega: 'Guatemala',
  municipio_entrega: 'Mixco',
  direccion_entrega: 'Zona 1, casa 4',
  referencias_entrega: 'Portón azul',
  metodo_pago: 'EFECTIVO',
  total: 90,
  detalles_pedidos: [
    { nombre_producto: 'Chow mein', cantidad: 2, subtotal: 90 },
  ],
};

describe('TelegramCanal', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('escapa HTML en los textos del pedido antes de enviarlo', async () => {
    const respuesta = new Response(null, { status: 200 });
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(respuesta);
    const canal = new TelegramCanal('token-secreto', 'chat-1');

    await canal.enviar({
      numero_pedido: 'A13B',
      fecha: '2026-12-12T18:00:00.000Z',
      cliente: { nombre: 'A&B <Ana>', telefono: '5555-1234' },
      entrega: {
        departamento: 'Guatemala',
        municipio: 'Mixco',
        direccion: '<calle & 1>',
        referencias: 'Casa > tienda',
      },
      pago: { metodo: 'EFECTIVO', total: 90 },
      items: [{ nombre: '<Chow & mein>', cantidad: 2, subtotal: 90 }],
      url_panel: 'https://ejemplo.test/admin/pedidos',
    });

    const cuerpo = JSON.parse(fetchMock.mock.calls[0][1]?.body as string) as {
      text: string;
      parse_mode: string;
      disable_web_page_preview: boolean;
    };
    expect(cuerpo.text).toContain('A&amp;B &lt;Ana&gt;');
    expect(cuerpo.text).toContain('&lt;calle &amp; 1&gt;');
    expect(cuerpo.text).toContain('Casa &gt; tienda');
    expect(cuerpo.text).toContain('2 × &lt;Chow &amp; mein&gt; — Q 90.00');
    expect(cuerpo.parse_mode).toBe('HTML');
    expect(cuerpo.disable_web_page_preview).toBe(true);
    expect(fetchMock.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('envía la boleta con sendPhoto e identifica pedido, cliente y total', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response(null, { status: 200 }));
    const canal = new TelegramCanal('token-secreto', 'chat-1');

    await canal.enviarBoleta({
      numero_pedido: 'A13B',
      nombre_cliente: 'Ana & Luis',
      total: 90,
      url: 'https://res.cloudinary.com/demo/image/upload/boleta.webp',
    });

    expect(fetchMock.mock.calls[0][0]).toContain('/sendPhoto');
    const cuerpo = JSON.parse(fetchMock.mock.calls[0][1]?.body as string) as {
      photo: string;
      caption: string;
      parse_mode: string;
    };
    expect(cuerpo.photo).toContain('cloudinary.com');
    expect(cuerpo.caption).toContain('A13B');
    expect(cuerpo.caption).toContain('Ana &amp; Luis');
    expect(cuerpo.caption).toContain('Q 90.00');
    expect(cuerpo.parse_mode).toBe('HTML');
  });
});

describe('NotificacionesService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete process.env.FRONTEND_URL;
  });

  it('arma el aviso con los datos del pedido sin incluir correo ni token de seguimiento', async () => {
    process.env.FRONTEND_URL = 'https://restaurante.test/';
    const findUnique = jest.fn().mockResolvedValue(pedidoEjemplo);
    const prisma = {
      pedidos: { findUnique },
    } as unknown as PrismaService;
    const enviar = jest.fn().mockResolvedValue(undefined);
    const canal: CanalNotificacion = {
      enviar,
      enviarBoleta: jest.fn().mockResolvedValue(undefined),
    };
    const servicio = new NotificacionesService(prisma, canal);

    await servicio.avisarPedidoNuevo('pedido-1');

    expect(enviar).toHaveBeenCalledWith({
      numero_pedido: 'A13B',
      fecha: '2026-12-12T18:00:00.000Z',
      cliente: { nombre: 'Ana Cliente', telefono: '5555-1234' },
      entrega: {
        departamento: 'Guatemala',
        municipio: 'Mixco',
        direccion: 'Zona 1, casa 4',
        referencias: 'Portón azul',
      },
      pago: { metodo: 'EFECTIVO', total: 90 },
      items: [{ nombre: 'Chow mein', cantidad: 2, subtotal: 90 }],
      url_panel: 'https://restaurante.test/admin/pedidos',
    });
  });

  it('registra el error del canal y no lo propaga', async () => {
    const findUnique = jest.fn().mockResolvedValue(pedidoEjemplo);
    const prisma = {
      pedidos: { findUnique },
    } as unknown as PrismaService;
    const canal: CanalNotificacion = {
      enviar: jest.fn().mockRejectedValue(new Error('fallo de Telegram')),
      enviarBoleta: jest.fn().mockResolvedValue(undefined),
    };
    const servicio = new NotificacionesService(prisma, canal);
    const errorLogger = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    await expect(
      servicio.avisarPedidoNuevo('pedido-1'),
    ).resolves.toBeUndefined();
    expect(errorLogger).toHaveBeenCalled();
  });
});
