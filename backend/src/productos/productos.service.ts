import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { estado_producto, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage.service';
import { CrearProductoDto } from './dto/crear-producto.dto';
import { ActualizarProductoDto } from './dto/actualizar-producto.dto';
import { ConsultaProductosDto } from './dto/consulta-productos.dto';
import { AjustarStockDto } from './dto/ajustar-stock.dto';

const MAX_IMAGENES = 8;

const INCLUDE = {
  categorias: { select: { id: true, nombre: true } },
  imagenes_productos: {
    select: {
      id: true,
      url_imagen: true,
      es_imagen_principal: true,
      orden_visualizacion: true,
    },
    orderBy: [{ es_imagen_principal: 'desc' }, { orden_visualizacion: 'asc' }],
  },
} satisfies Prisma.productosInclude;

@Injectable()
export class ProductosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private traducirError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException('Ya existe un producto con ese código.');
      }
      if (error.code === 'P2003') {
        throw new BadRequestException('La categoría indicada no existe.');
      }
      if (error.code === 'P2025') {
        throw new NotFoundException('Producto no encontrado.');
      }
    }
    throw error;
  }

  // ---------- Lectura ----------

  async listar(consulta: ConsultaProductosDto, soloActivos: boolean) {
    const pagina = consulta.pagina ?? 1;
    const limite = consulta.limite ?? 12;

    const where: Prisma.productosWhereInput = {
      ...(soloActivos
        ? { estado: estado_producto.ACTIVO }
        : consulta.estado
          ? { estado: consulta.estado }
          : {}),
      ...(consulta.categoria_id ? { categoria_id: consulta.categoria_id } : {}),
      ...(consulta.buscar
        ? {
            OR: [
              { nombre: { contains: consulta.buscar, mode: 'insensitive' } },
              { codigo_producto: { contains: consulta.buscar, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.productos.count({ where }),
      this.prisma.productos.findMany({
        where,
        include: INCLUDE,
        orderBy: { nombre: 'asc' },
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

  async obtener(id: string, soloActivos: boolean) {
    const producto = await this.prisma.productos.findFirst({
      where: { id, ...(soloActivos ? { estado: estado_producto.ACTIVO } : {}) },
      include: INCLUDE,
    });
    if (!producto) throw new NotFoundException('Producto no encontrado.');
    return producto;
  }

  // ---------- Gestión ----------

  async crear(dto: CrearProductoDto) {
    const existencia = dto.existencia ?? 0;
    try {
      return await this.prisma.productos.create({
        data: {
          codigo_producto: dto.codigo_producto,
          nombre: dto.nombre,
          descripcion: dto.descripcion ?? null,
          precio: dto.precio,
          existencia,
          estado:
            dto.estado ??
            (existencia > 0 ? estado_producto.ACTIVO : estado_producto.AGOTADO),
          categoria_id: dto.categoria_id ?? null,
        },
        include: INCLUDE,
      });
    } catch (error) {
      this.traducirError(error);
    }
  }

  async actualizar(id: string, dto: ActualizarProductoDto) {
    await this.obtener(id, false);
    try {
      return await this.prisma.productos.update({
        where: { id },
        data: { ...dto, fecha_modificacion: new Date() },
        include: INCLUDE,
      });
    } catch (error) {
      this.traducirError(error);
    }
  }

  // No se borra: los pedidos históricos referencian al producto.
  async desactivar(id: string) {
    await this.obtener(id, false);
    await this.prisma.productos.update({
      where: { id },
      data: { estado: estado_producto.INACTIVO, fecha_modificacion: new Date() },
    });
    return { mensaje: 'Producto desactivado. Ya no aparece en el catálogo.' };
  }

  async ajustarStock(id: string, dto: AjustarStockDto, usuarioId: string) {
    await this.obtener(id, false);

    await this.prisma.$transaction(async (tx) => {
      const actual = await tx.productos.findUniqueOrThrow({
        where: { id },
        select: { existencia: true, estado: true },
      });

      const delta = dto.tipo_movimiento === 'ENTRADA' ? dto.cantidad : -dto.cantidad;
      const nueva = actual.existencia + delta;
      if (nueva < 0) {
        throw new BadRequestException(
          `Existencia insuficiente. Disponible: ${actual.existencia}.`,
        );
      }

      let estado = actual.estado;
      if (nueva === 0 && estado === estado_producto.ACTIVO) {
        estado = estado_producto.AGOTADO;
      } else if (nueva > 0 && estado === estado_producto.AGOTADO) {
        estado = estado_producto.ACTIVO;
      }

      await tx.productos.update({
        where: { id },
        data: { existencia: nueva, estado, fecha_modificacion: new Date() },
      });

      await tx.movimientos_inventario.create({
        data: {
          producto_id: id,
          tipo_movimiento: dto.tipo_movimiento,
          cantidad: dto.cantidad,
          motivo: dto.motivo ?? null,
          usuario_responsable_id: usuarioId,
        },
      });
    });

    return this.obtener(id, false);
  }

  // ---------- Imágenes ----------

  async agregarImagenes(productoId: string, archivos: Express.Multer.File[]) {
    if (!archivos?.length) {
      throw new BadRequestException('Envía al menos una imagen en el campo "imagenes".');
    }
    await this.obtener(productoId, false);

    const existentes = await this.prisma.imagenes_productos.findMany({
      where: { producto_id: productoId },
      select: { es_imagen_principal: true, orden_visualizacion: true },
    });
    if (existentes.length + archivos.length > MAX_IMAGENES) {
      throw new BadRequestException(
        `Máximo ${MAX_IMAGENES} imágenes por producto (ya tiene ${existentes.length}).`,
      );
    }

    const hayPrincipal = existentes.some((i) => i.es_imagen_principal);
    const maxOrden = existentes.reduce((m, i) => Math.max(m, i.orden_visualizacion), -1);

    const subidas: { url: string; path: string }[] = [];
    try {
      for (const archivo of archivos) {
        subidas.push(await this.storage.subir(productoId, archivo));
      }
      await this.prisma.$transaction(
        subidas.map((s, i) =>
          this.prisma.imagenes_productos.create({
            data: {
              producto_id: productoId,
              url_imagen: s.url,
              identificador_cloudinary: s.path,
              es_imagen_principal: !hayPrincipal && i === 0,
              orden_visualizacion: maxOrden + 1 + i,
            },
          }),
        ),
      );
    } catch (error) {
      // Si algo falla, no dejar archivos huérfanos en Cloudinary.
      await this.storage.eliminar(subidas.map((s) => s.path));
      throw error;
    }

    return this.obtener(productoId, false);
  }

  async marcarPrincipal(productoId: string, imagenId: string) {
    const imagen = await this.prisma.imagenes_productos.findFirst({
      where: { id: imagenId, producto_id: productoId },
      select: { id: true },
    });
    if (!imagen) throw new NotFoundException('Imagen no encontrada.');

    await this.prisma.$transaction([
      this.prisma.imagenes_productos.updateMany({
        where: { producto_id: productoId },
        data: { es_imagen_principal: false },
      }),
      this.prisma.imagenes_productos.update({
        where: { id: imagenId },
        data: { es_imagen_principal: true },
      }),
    ]);
    return this.obtener(productoId, false);
  }

  async reordenarImagenes(productoId: string, orden: string[]) {
    await this.obtener(productoId, false);
    const existentes = await this.prisma.imagenes_productos.findMany({
      where: { producto_id: productoId },
      select: { id: true, es_imagen_principal: true },
    });

    const idsExistentes = new Set(existentes.map((imagen) => imagen.id));
    if (
      orden.length !== existentes.length ||
      new Set(orden).size !== existentes.length ||
      orden.some((id) => !idsExistentes.has(id))
    ) {
      throw new BadRequestException(
        'Envía cada imagen del producto una sola vez para cambiar el orden.',
      );
    }

    const principal = existentes.find((imagen) => imagen.es_imagen_principal);
    if (principal && orden[0] !== principal.id) {
      throw new BadRequestException(
        'La imagen principal debe mantenerse al inicio.',
      );
    }

    await this.prisma.$transaction(
      orden.map((id, indice) =>
        this.prisma.imagenes_productos.updateMany({
          where: { id, producto_id: productoId },
          data: { orden_visualizacion: indice },
        }),
      ),
    );

    return this.obtener(productoId, false);
  }

  async eliminarImagen(productoId: string, imagenId: string) {
    const imagen = await this.prisma.imagenes_productos.findFirst({
      where: { id: imagenId, producto_id: productoId },
    });
    if (!imagen) throw new NotFoundException('Imagen no encontrada.');

    await this.prisma.imagenes_productos.delete({ where: { id: imagenId } });
    await this.storage.eliminar([imagen.identificador_cloudinary]);

    if (imagen.es_imagen_principal) {
      const siguiente = await this.prisma.imagenes_productos.findFirst({
        where: { producto_id: productoId },
        orderBy: { orden_visualizacion: 'asc' },
        select: { id: true },
      });
      if (siguiente) {
        await this.prisma.imagenes_productos.update({
          where: { id: siguiente.id },
          data: { es_imagen_principal: true },
        });
      }
    }
    return this.obtener(productoId, false);
  }
}