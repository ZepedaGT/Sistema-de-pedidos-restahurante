import { Inject, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CANAL_NOTIFICACION } from './canal-notificacion';
import type { CanalNotificacion } from './canal-notificacion';
import type { AvisoPedido } from './aviso-pedido';

@Injectable()
export class NotificacionesService {
  private readonly logger = new Logger(NotificacionesService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(CANAL_NOTIFICACION)
    private readonly canal: CanalNotificacion,
  ) {}

  async avisarPedidoNuevo(pedidoId: string): Promise<void> {
    try {
      const pedido = await this.prisma.pedidos.findUnique({
        where: { id: pedidoId },
        select: {
          id: true,
          numero_pedido: true,
          fecha_creacion: true,
          nombre_cliente: true,
          telefono_entrega: true,
          departamento_entrega: true,
          municipio_entrega: true,
          direccion_entrega: true,
          referencias_entrega: true,
          metodo_pago: true,
          total: true,
          detalles_pedidos: {
            select: {
              nombre_producto: true,
              cantidad: true,
              subtotal: true,
            },
          },
        },
      });

      if (!pedido) {
        throw new Error('No se encontró el pedido para notificar.');
      }
      if (!pedido.nombre_cliente) {
        throw new Error('El pedido no tiene nombre de cliente.');
      }

      const frontendUrl = (process.env.FRONTEND_URL ?? '')
        .split(',')[0]
        .trim()
        .replace(/\/+$/, '');
      const aviso: AvisoPedido = {
        numero_pedido: pedido.numero_pedido,
        fecha: pedido.fecha_creacion.toISOString(),
        cliente: {
          nombre: pedido.nombre_cliente,
          telefono: pedido.telefono_entrega,
        },
        entrega: {
          departamento: pedido.departamento_entrega,
          municipio: pedido.municipio_entrega,
          direccion: pedido.direccion_entrega,
          referencias: pedido.referencias_entrega ?? '',
        },
        pago: {
          metodo: pedido.metodo_pago,
          total: Number(pedido.total),
        },
        items: pedido.detalles_pedidos.map((item) => ({
          nombre: item.nombre_producto,
          cantidad: item.cantidad,
          subtotal: Number(item.subtotal),
        })),
        url_panel: `${frontendUrl}/admin/pedidos`,
      };

      await this.canal.enviar(aviso);
    } catch (error) {
      const tipoError =
        error instanceof Error ? error.name : 'Error desconocido';
      this.logger.error(
        `No se pudo enviar el aviso del pedido ${pedidoId}.`,
        tipoError,
      );
    }
  }

  async avisarBoletaPedido(pedidoId: string, url: string): Promise<void> {
    try {
      const pedido = await this.prisma.pedidos.findUnique({
        where: { id: pedidoId },
        select: {
          numero_pedido: true,
          nombre_cliente: true,
          metodo_pago: true,
          total: true,
          comprobante_url: true,
        },
      });

      if (!pedido || !pedido.nombre_cliente || !pedido.comprobante_url) {
        throw new Error('No se encontró la boleta del pedido para notificar.');
      }
      if (pedido.metodo_pago !== 'TRANSFERENCIA') {
        throw new Error(
          'La boleta pertenece a un pedido que no es transferencia.',
        );
      }

      await this.canal.enviarBoleta({
        numero_pedido: pedido.numero_pedido,
        nombre_cliente: pedido.nombre_cliente,
        total: Number(pedido.total),
        url,
      });
    } catch (error) {
      const tipoError =
        error instanceof Error ? error.name : 'Error desconocido';
      this.logger.error(
        `No se pudo enviar la boleta del pedido ${pedidoId}.`,
        tipoError,
      );
    }
  }
}
