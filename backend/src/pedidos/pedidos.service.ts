import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { UsuarioSesion } from '../auth/auth.service';
import { CrearPedidoDto } from './dto/crear-pedido.dto';
import { ConsultaAdminPedidosDto } from './dto/consulta-admin-pedidos.dto';
import { generarNumeroPedido } from './numero-pedido';

const DETALLE_SELECT = {
  nombre_producto: true,
  codigo_producto: true,
  cantidad: true,
  precio_unitario: true,
  subtotal: true,
} satisfies Prisma.detalles_pedidosSelect;

const PEDIDO_ADMIN_SELECT = {
  id: true,
  numero_pedido: true,
  estado: true,
  estado_pago: true,
  total: true,
  fecha_creacion: true,
  departamento_entrega: true,
  municipio_entrega: true,
  direccion_entrega: true,
  referencias_entrega: true,
  telefono_entrega: true,
  usuarios: {
    select: { id: true, nombre_completo: true, correo: true },
  },
  detalles_pedidos: {
    select: { nombre_producto: true, cantidad: true, subtotal: true },
  },
} satisfies Prisma.pedidosSelect;

@Injectable()
export class PedidosService {
  constructor(private readonly prisma: PrismaService) {}

  async crear(dto: CrearPedidoDto, usuario: UsuarioSesion) {
    for (let intento = 1; intento <= 5; intento += 1) {
      try {
        return await this.crearEnTransaccion(
          dto,
          usuario,
          generarNumeroPedido(intento <= 3 ? 4 : 5),
        );
      } catch (error) {
        if (!this.esColisionNumeroPedido(error) || intento === 5) {
          throw error;
        }
      }
    }

    throw new Error('No fue posible asignar un número al pedido.');
  }

  private esColisionNumeroPedido(error: unknown): boolean {
    if (
      !(error instanceof Prisma.PrismaClientKnownRequestError) ||
      error.code !== 'P2002'
    ) {
      return false;
    }

    const target = error.meta?.target;
    return Array.isArray(target)
      ? target.includes('numero_pedido')
      : typeof target === 'string' && target.includes('numero_pedido');
  }

  private crearEnTransaccion(
    dto: CrearPedidoDto,
    usuario: UsuarioSesion,
    numeroPedido: string,
  ) {
    const idsProductos = [
      ...new Set(dto.items.map((item) => item.producto_id)),
    ];

    return this.prisma.$transaction(async (tx) => {
      const productos = await tx.productos.findMany({
        where: { id: { in: idsProductos }, estado: 'ACTIVO' },
        select: {
          id: true,
          codigo_producto: true,
          nombre: true,
          precio: true,
        },
      });

      if (productos.length !== idsProductos.length) {
        throw new BadRequestException(
          'Uno o más productos no existen o están inactivos',
        );
      }

      const porId = new Map(
        productos.map((producto) => [producto.id, producto]),
      );
      let subtotal = new Prisma.Decimal(0);
      const detalles = dto.items.map((item) => {
        const producto = porId.get(item.producto_id);
        if (!producto) {
          throw new BadRequestException('Producto no disponible');
        }

        const precio = producto.precio;
        const totalDetalle = precio.mul(item.cantidad);
        subtotal = subtotal.plus(totalDetalle);

        return {
          producto_id: producto.id,
          nombre_producto: producto.nombre,
          codigo_producto: producto.codigo_producto,
          precio_unitario: precio,
          cantidad: item.cantidad,
          subtotal: totalDetalle,
        };
      });

      const direccion = dto.direccion_id
        ? await tx.direcciones.findFirst({
            where: { id: dto.direccion_id, usuario_id: usuario.id },
          })
        : null;

      if (dto.direccion_id && !direccion) {
        throw new NotFoundException('Dirección no encontrada');
      }

      if (dto.horario_entrega_id) {
        const horario = await tx.horarios_entrega.findFirst({
          where: { id: dto.horario_entrega_id, esta_activo: true },
          select: { id: true },
        });

        if (!horario) {
          throw new NotFoundException('Horario de entrega no encontrado');
        }
      }

      const departamento = dto.departamento_entrega ?? direccion?.departamento;
      const municipio = dto.municipio_entrega ?? direccion?.municipio;
      const direccionEntrega =
        dto.direccion_entrega ?? direccion?.direccion_completa;
      const telefono = dto.telefono_entrega ?? direccion?.telefono_contacto;

      if (!departamento || !municipio || !direccionEntrega || !telefono) {
        throw new BadRequestException(
          'Indica una dirección guardada o completa los datos de entrega',
        );
      }

      const pedido = await tx.pedidos.create({
        data: {
          numero_pedido: numeroPedido,
          usuario_id: usuario.id,
          direccion_id: direccion?.id ?? null,
          horario_entrega_id: dto.horario_entrega_id ?? null,
          departamento_entrega: departamento,
          municipio_entrega: municipio,
          direccion_entrega: direccionEntrega,
          referencias_entrega:
            dto.referencias_entrega ??
            direccion?.referencias_adicionales ??
            null,
          telefono_entrega: telefono,
          subtotal,
          total: subtotal,
          metodo_pago: dto.metodo_pago,
          observaciones: dto.observaciones ?? null,
          detalles_pedidos: { create: detalles },
        },
        select: {
          id: true,
          numero_pedido: true,
          estado: true,
          estado_pago: true,
          subtotal: true,
          total: true,
          fecha_creacion: true,
          detalles_pedidos: { select: DETALLE_SELECT },
        },
      });

      return pedido;
    });
  }

  async listarAdmin(consulta: ConsultaAdminPedidosDto) {
    const pagina = consulta.pagina ?? 1;
    const limite = consulta.limite ?? 15;
    const where: Prisma.pedidosWhereInput = consulta.estado
      ? { estado: consulta.estado }
      : {};

    const [total, items] = await this.prisma.$transaction([
      this.prisma.pedidos.count({ where }),
      this.prisma.pedidos.findMany({
        where,
        select: PEDIDO_ADMIN_SELECT,
        orderBy: { fecha_creacion: 'desc' },
        skip: (pagina - 1) * limite,
        take: limite,
      }),
    ]);

    return {
      items,
      total,
      pagina,
      limite,
      total_paginas: Math.max(1, Math.ceil(total / limite)),
    };
  }

  async seguimiento(numeroPedido: string) {
    const pedido = await this.prisma.pedidos.findUnique({
      where: { numero_pedido: numeroPedido },
      select: {
        numero_pedido: true,
        estado: true,
        estado_pago: true,
        total: true,
        fecha_creacion: true,
        detalles_pedidos: { select: DETALLE_SELECT },
      },
    });

    if (!pedido) throw new NotFoundException('Pedido no encontrado');
    return pedido;
  }

  misPedidos(usuarioId: string) {
    return this.prisma.pedidos.findMany({
      where: { usuario_id: usuarioId },
      orderBy: { fecha_creacion: 'desc' },
      take: 50,
      select: {
        id: true,
        numero_pedido: true,
        estado: true,
        estado_pago: true,
        direccion_entrega: true,
        total: true,
        fecha_creacion: true,
        detalles_pedidos: { select: DETALLE_SELECT },
      },
    });
  }
}
