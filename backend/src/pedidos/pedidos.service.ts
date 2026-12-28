import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { isEmail, isUUID } from 'class-validator';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import { StorageService } from '../storage.service';
import type { UsuarioSesion } from '../auth/auth.service';
import { CrearPedidoDto } from './dto/crear-pedido.dto';
import { ConsultaAdminPedidosDto } from './dto/consulta-admin-pedidos.dto';
import type { ActualizarEstadoPagoDto } from './dto/actualizar-estado-pago.dto';
import type { ActualizarEstadoPedidoDto } from './dto/actualizar-estado-pedido.dto';
import type { GuardarDireccionDto } from './dto/guardar-direccion.dto';
import { generarNumeroPedido } from './numero-pedido';
import { CodigoError } from '../common/errors/codigos-error';

const DEPARTAMENTO_ENTREGA = 'Jutiapa';
const MUNICIPIO_ENTREGA = 'Pasaco';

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
  metodo_pago: true,
  departamento_entrega: true,
  municipio_entrega: true,
  direccion_entrega: true,
  referencias_entrega: true,
  telefono_entrega: true,
  usuario_id: true,
  nombre_cliente: true,
  correo_cliente: true,
  usuarios: {
    select: { id: true, nombre_completo: true, correo: true },
  },
  detalles_pedidos: {
    select: { nombre_producto: true, cantidad: true, subtotal: true },
  },
} satisfies Prisma.pedidosSelect;

@Injectable()
export class PedidosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificaciones: NotificacionesService,
    private readonly storage: StorageService,
  ) {}

  async crear(dto: CrearPedidoDto, usuario: UsuarioSesion | null) {
    if (
      new Set(dto.items.map((item) => item.producto_id)).size !==
      dto.items.length
    ) {
      throw new BadRequestException(
        'No repitas un producto en la lista del pedido.',
      );
    }

    const cliente = usuario
      ? {
          nombre: usuario.nombre_completo,
          correo: usuario.correo.trim().toLowerCase(),
        }
      : this.validarDatosInvitado(dto);

    for (let intento = 1; intento <= 5; intento += 1) {
      try {
        const pedido = await this.crearEnTransaccion(
          dto,
          usuario,
          cliente,
          generarNumeroPedido(4),
        );
        await this.notificaciones.avisarPedidoNuevo(pedido.id);
        if (usuario) {
          return {
            id: pedido.id,
            numero_pedido: pedido.numero_pedido,
            estado: pedido.estado,
            estado_pago: pedido.estado_pago,
            subtotal: pedido.subtotal,
            total: pedido.total,
            fecha_creacion: pedido.fecha_creacion,
            detalles_pedidos: pedido.detalles_pedidos,
          };
        }
        return pedido;
      } catch (error) {
        if (!this.esColisionNumeroPedido(error) || intento === 5) {
          throw error;
        }
      }
    }

    throw new Error('No fue posible asignar un número al pedido.');
  }

  private validarDatosInvitado(dto: CrearPedidoDto) {
    const nombre = dto.nombre_cliente?.trim();
    const correo = dto.correo_cliente?.trim().toLowerCase();
    if (
      !nombre ||
      nombre.length < 2 ||
      nombre.length > 160 ||
      !correo ||
      correo.length > 255 ||
      !isEmail(correo)
    ) {
      throw new BadRequestException(
        'Indica un nombre válido y un correo válido para el pedido.',
      );
    }
    return { nombre, correo };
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
    usuario: UsuarioSesion | null,
    cliente: { nombre: string; correo: string },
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
          existencia: true,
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
        if (producto.existencia < item.cantidad) {
          throw new BadRequestException({
            codigo: CodigoError.STOCK_INSUFICIENTE,
            mensaje: `Existencia insuficiente para ${producto.nombre}. Disponible: ${producto.existencia}.`,
          });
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

      const direccion =
        dto.direccion_id && usuario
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

      const direccionEntrega =
        dto.direccion_entrega ?? direccion?.direccion_completa;
      const telefono = dto.telefono_entrega ?? direccion?.telefono_contacto;

      if (!direccionEntrega || !telefono) {
        throw new BadRequestException(
          'Indica una dirección guardada o completa los datos de entrega',
        );
      }

      const pedido = await tx.pedidos.create({
        data: {
          numero_pedido: numeroPedido,
          usuario_id: usuario?.id ?? null,
          nombre_cliente: cliente.nombre,
          correo_cliente: cliente.correo,
          direccion_id: direccion?.id ?? null,
          horario_entrega_id: dto.horario_entrega_id ?? null,
          departamento_entrega: DEPARTAMENTO_ENTREGA,
          municipio_entrega: MUNICIPIO_ENTREGA,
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
          token_seguimiento: true,
          detalles_pedidos: { select: DETALLE_SELECT },
        },
      });

      for (const item of dto.items) {
        const actualizacion = await tx.productos.updateMany({
          where: {
            id: item.producto_id,
            estado: 'ACTIVO',
            existencia: { gte: item.cantidad },
          },
          data: {
            existencia: { decrement: item.cantidad },
            fecha_modificacion: new Date(),
          },
        });
        if (actualizacion.count !== 1) {
          throw new BadRequestException(
            'La existencia de un producto cambió. Actualiza el carrito e intenta de nuevo.',
          );
        }

        const productoActualizado = await tx.productos.findUnique({
          where: { id: item.producto_id },
          select: { existencia: true },
        });
        if (productoActualizado?.existencia === 0) {
          await tx.productos.update({
            where: { id: item.producto_id },
            data: { estado: 'AGOTADO' },
          });
        }

        await tx.movimientos_inventario.create({
          data: {
            producto_id: item.producto_id,
            pedido_referencia_id: pedido.id,
            tipo_movimiento: 'SALIDA',
            cantidad: item.cantidad,
            motivo: `Pedido ${numeroPedido}`,
            usuario_responsable_id: usuario?.id ?? null,
          },
        });
      }

      return pedido;
    });
  }

  private filtroPedidoPropio(
    pedidoId: string,
    usuario: UsuarioSesion | null,
    tokenSeguimiento?: string,
  ): Prisma.pedidosWhereInput {
    if (usuario) {
      return { id: pedidoId, usuario_id: usuario.id };
    }
    if (!tokenSeguimiento || !isUUID(tokenSeguimiento)) {
      throw new UnauthorizedException('Se requiere una sesión o token válido.');
    }
    return {
      id: pedidoId,
      usuario_id: null,
      token_seguimiento: tokenSeguimiento,
    };
  }

  async subirComprobante(
    pedidoId: string,
    usuario: UsuarioSesion | null,
    tokenSeguimiento: string | undefined,
    archivo: Express.Multer.File | undefined,
  ) {
    if (!archivo) {
      throw new BadRequestException('Selecciona una imagen de comprobante.');
    }
    const where = this.filtroPedidoPropio(pedidoId, usuario, tokenSeguimiento);
    const pedido = await this.prisma.pedidos.findFirst({
      where,
      select: {
        id: true,
        metodo_pago: true,
        comprobante_url: true,
        comprobante_public_id: true,
      },
    });
    if (!pedido) throw new NotFoundException('Pedido no encontrado.');
    if (pedido.metodo_pago !== 'TRANSFERENCIA') {
      throw new BadRequestException(
        'Solo los pedidos por transferencia admiten boleta.',
      );
    }
    if (pedido.comprobante_url || pedido.comprobante_public_id) {
      throw new ConflictException('Este pedido ya tiene una boleta cargada.');
    }

    const subida = await this.storage.subirBoleta(pedidoId, archivo);
    let urlTemporal: string;
    try {
      urlTemporal = this.storage.urlTemporalBoleta(subida.path, subida.url);
    } catch (error) {
      await this.storage.eliminar([subida.path]);
      throw error;
    }
    const fecha = new Date();
    let actualizacion: { count: number };
    try {
      actualizacion = await this.prisma.pedidos.updateMany({
        where: {
          ...where,
          metodo_pago: 'TRANSFERENCIA',
          comprobante_url: null,
          comprobante_public_id: null,
        },
        data: {
          comprobante_url: subida.url,
          comprobante_public_id: subida.path,
          comprobante_fecha: fecha,
        },
      });
    } catch (error) {
      await this.storage.eliminar([subida.path]);
      throw error;
    }

    if (actualizacion.count !== 1) {
      await this.storage.eliminar([subida.path]);
      throw new ConflictException('Este pedido ya tiene una boleta cargada.');
    }

    void this.notificaciones.avisarBoletaPedido(pedidoId, urlTemporal);
    return { comprobante_fecha: fecha };
  }

  async obtenerComprobante(
    pedidoId: string,
    usuario: UsuarioSesion | null,
    tokenSeguimiento?: string,
  ) {
    const pedido = await this.prisma.pedidos.findFirst({
      where: this.filtroPedidoPropio(pedidoId, usuario, tokenSeguimiento),
      select: {
        metodo_pago: true,
        comprobante_url: true,
        comprobante_public_id: true,
        comprobante_fecha: true,
      },
    });
    if (!pedido) throw new NotFoundException('Pedido no encontrado.');
    if (pedido.metodo_pago !== 'TRANSFERENCIA') {
      throw new BadRequestException(
        'Este pedido no utiliza transferencia bancaria.',
      );
    }
    if (!pedido.comprobante_url || !pedido.comprobante_public_id) {
      throw new NotFoundException('Este pedido todavía no tiene boleta.');
    }
    return {
      comprobante_url: this.storage.urlTemporalBoleta(
        pedido.comprobante_public_id,
        pedido.comprobante_url,
      ),
      comprobante_fecha: pedido.comprobante_fecha,
    };
  }

  async actualizarEstadoPago(
    pedidoId: string,
    estadoPago: ActualizarEstadoPagoDto['estado_pago'],
  ) {
    const actualizacion = await this.prisma.pedidos.updateMany({
      where: { id: pedidoId },
      data: { estado_pago: estadoPago },
    });
    if (actualizacion.count !== 1) {
      throw new NotFoundException('Pedido no encontrado.');
    }
    return this.prisma.pedidos.findUniqueOrThrow({
      where: { id: pedidoId },
      select: { id: true, estado_pago: true },
    });
  }

  async actualizarEstadoPedido(
    pedidoId: string,
    estado: ActualizarEstadoPedidoDto['estado'],
    usuarioResponsableId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const pedido = await tx.pedidos.findUnique({
        where: { id: pedidoId },
        select: { estado: true },
      });
      if (!pedido) throw new NotFoundException('Pedido no encontrado.');

      if (pedido.estado !== estado) {
        await tx.pedidos.update({
          where: { id: pedidoId },
          data: { estado },
        });
        await tx.historial_pedidos.create({
          data: {
            pedido_id: pedidoId,
            estado_anterior: pedido.estado,
            estado_nuevo: estado,
            usuario_responsable_id: usuarioResponsableId,
          },
        });
      }

      return { id: pedidoId, estado };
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

  async seguimiento(numeroPedido: string, token: string) {
    const pedido = await this.prisma.pedidos.findFirst({
      where: { numero_pedido: numeroPedido, token_seguimiento: token },
      select: {
        numero_pedido: true,
        estado: true,
        estado_pago: true,
        total: true,
        fecha_creacion: true,
        detalles_pedidos: { select: DETALLE_SELECT },
      },
    });

    if (!pedido) throw new NotFoundException('Pedido no encontrado.');
    return pedido;
  }

  async misPedidos(usuarioId: string) {
    const pedidos = await this.prisma.pedidos.findMany({
      where: { usuario_id: usuarioId },
      orderBy: { fecha_creacion: 'desc' },
      take: 50,
      select: {
        id: true,
        numero_pedido: true,
        estado: true,
        estado_pago: true,
        metodo_pago: true,
        comprobante_url: true,
        comprobante_fecha: true,
        direccion_entrega: true,
        total: true,
        fecha_creacion: true,
        detalles_pedidos: { select: DETALLE_SELECT },
      },
    });
    return pedidos.map(({ comprobante_url, ...pedido }) => ({
      ...pedido,
      tiene_comprobante: Boolean(comprobante_url),
    }));
  }

  listarDirecciones(usuarioId: string) {
    return this.prisma.direcciones.findMany({
      where: { usuario_id: usuarioId },
      select: {
        id: true,
        nombre_referencia: true,
        departamento: true,
        municipio: true,
        direccion_completa: true,
        referencias_adicionales: true,
        telefono_contacto: true,
        es_direccion_principal: true,
      },
      orderBy: [{ es_direccion_principal: 'desc' }, { fecha_creacion: 'asc' }],
    });
  }

  guardarDireccion(usuarioId: string, dto: GuardarDireccionDto) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw<Array<{ id: string }>>(
        Prisma.sql`SELECT id FROM public.usuarios WHERE id = ${usuarioId}::uuid FOR UPDATE`,
      );
      const cantidad = await tx.direcciones.count({
        where: { usuario_id: usuarioId },
      });
      if (cantidad >= 3) {
        throw new BadRequestException(
          'Solo puedes guardar un máximo de 3 direcciones.',
        );
      }

      return tx.direcciones.create({
        data: {
          usuario_id: usuarioId,
          nombre_referencia: dto.nombre_referencia || null,
          departamento: DEPARTAMENTO_ENTREGA,
          municipio: MUNICIPIO_ENTREGA,
          direccion_completa: dto.direccion_completa,
          referencias_adicionales: dto.referencias_adicionales || null,
          telefono_contacto: dto.telefono_contacto,
        },
        select: {
          id: true,
          nombre_referencia: true,
          departamento: true,
          municipio: true,
          direccion_completa: true,
          referencias_adicionales: true,
          telefono_contacto: true,
          es_direccion_principal: true,
        },
      });
    });
  }

  eliminarDireccion(usuarioId: string, direccionId: string) {
    return this.prisma.$transaction(async (tx) => {
      const direccion = await tx.direcciones.findFirst({
        where: { id: direccionId, usuario_id: usuarioId },
        select: { id: true },
      });
      if (!direccion) {
        throw new NotFoundException('Dirección no encontrada.');
      }

      await tx.pedidos.updateMany({
        where: { direccion_id: direccion.id, usuario_id: usuarioId },
        data: { direccion_id: null },
      });
      await tx.direcciones.delete({ where: { id: direccion.id } });
      return { mensaje: 'Dirección eliminada.' };
    });
  }
}
