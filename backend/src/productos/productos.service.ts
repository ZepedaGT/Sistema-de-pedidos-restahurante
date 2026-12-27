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
import { CodigoError } from '../common/errors/codigos-error';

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
    try {
      return await this.prisma.productos.create({
        data: {
          codigo_producto: dto.codigo_producto,
          nombre: dto.nombre,
          descripcion: dto.descripcion ?? null,
          precio: dto.precio,
          existencia: 0,
          estado: dto.estado ?? estado_producto.AGOTADO,
          categoria_id: dto.categoria_id ?? null,
        },
        include: INCLUDE,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException({
          codigo: CodigoError.CONFLICTO,
          mensaje: 'Ya existe un producto con ese código.',
        });
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new BadRequestException({
          codigo: CodigoError.VALIDACION,
          mensaje: 'La categoría indicada no existe.',
        });
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException({
          codigo: CodigoError.NO_ENCONTRADO,
          mensaje: 'Producto no encontrado.',
        });
      }
      throw error;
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
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException({
          codigo: CodigoError.CONFLICTO,
          mensaje: 'Ya existe un producto con ese código.',
        });
      }
      throw error;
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

  // ---------- Imágenes ----------

  async agregarImagenes(productoId: string, archivos: Express.Multer.File[]) {
    if (!archivos?.length) {
      throw new BadRequestException('Envía al menos una imagen en el campo "imagenes".');
    }
    await this.obtener(productoId, false);

    const subidas: { url: string; path: string }[] = [];
    try {
      for (const archivo of archivos) {
        subidas.push(await this.storage.subir(productoId, archivo));
      }
      await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw(
          Prisma.sql`SELECT id FROM public.productos WHERE id = ${productoId}::uuid FOR UPDATE`,
        );
        const existentes = await tx.imagenes_productos.findMany({
          where: { producto_id: productoId },
          select: { es_imagen_principal: true, orden_visualizacion: true },
        });
        if (existentes.length + subidas.length > MAX_IMAGENES) {
          throw new BadRequestException(
            `Máximo ${MAX_IMAGENES} imágenes por producto (ya tiene ${existentes.length}).`,
          );
        }

        const hayPrincipal = existentes.some((imagen) => imagen.es_imagen_principal);
        const maxOrden = existentes.reduce(
          (maximo, imagen) => Math.max(maximo, imagen.orden_visualizacion),
          -1,
        );
        for (const [indice, subida] of subidas.entries()) {
          await tx.imagenes_productos.create({
            data: {
              producto_id: productoId,
              url_imagen: subida.url,
              identificador_cloudinary: subida.path,
              es_imagen_principal: !hayPrincipal && indice === 0,
              orden_visualizacion: maxOrden + 1 + indice,
            },
          });
        }
      });
    } catch (error) {
      // Si algo falla, no dejar archivos huérfanos en Cloudinary.
      await this.storage.eliminar(subidas.map((s) => s.path));
      throw error;
    }

    return this.obtener(productoId, false);
  }

  async marcarPrincipal(productoId: string, imagenId: string) {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(
        Prisma.sql`SELECT id FROM public.productos WHERE id = ${productoId}::uuid FOR UPDATE`,
      );
      const imagenes = await tx.imagenes_productos.findMany({
        where: { producto_id: productoId },
        select: { id: true, orden_visualizacion: true },
        orderBy: { orden_visualizacion: 'asc' },
      });
      if (!imagenes.some((imagen) => imagen.id === imagenId)) {
        throw new NotFoundException('Imagen no encontrada.');
      }

      const ordenadas = [
        imagenes.find((imagen) => imagen.id === imagenId)!,
        ...imagenes.filter((imagen) => imagen.id !== imagenId),
      ];
      await tx.imagenes_productos.updateMany({
        where: { producto_id: productoId },
        data: { es_imagen_principal: false },
      });
      for (const [indice, imagen] of ordenadas.entries()) {
        await tx.imagenes_productos.update({
          where: { id: imagen.id },
          data: {
            es_imagen_principal: indice === 0,
            orden_visualizacion: indice,
          },
        });
      }
    });
    return this.obtener(productoId, false);
  }

  async reordenarImagenes(productoId: string, orden: string[]) {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(
        Prisma.sql`SELECT id FROM public.productos WHERE id = ${productoId}::uuid FOR UPDATE`,
      );
      const existentes = await tx.imagenes_productos.findMany({
        where: { producto_id: productoId },
        select: { id: true },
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

      await tx.imagenes_productos.updateMany({
        where: { producto_id: productoId },
        data: { es_imagen_principal: false },
      });
      for (const [indice, id] of orden.entries()) {
        await tx.imagenes_productos.update({
          where: { id },
          data: {
            orden_visualizacion: indice,
            es_imagen_principal: indice === 0,
          },
        });
      }
    });

    return this.obtener(productoId, false);
  }

  async eliminarImagen(productoId: string, imagenId: string) {
    const imagen = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(
        Prisma.sql`SELECT id FROM public.productos WHERE id = ${productoId}::uuid FOR UPDATE`,
      );
      const actual = await tx.imagenes_productos.findFirst({
        where: { id: imagenId, producto_id: productoId },
      });
      if (!actual) throw new NotFoundException('Imagen no encontrada.');

      const restantes = await tx.imagenes_productos.findMany({
        where: { producto_id: productoId, id: { not: imagenId } },
        select: {
          id: true,
          orden_visualizacion: true,
          es_imagen_principal: true,
        },
        orderBy: { orden_visualizacion: 'asc' },
      });
      await tx.imagenes_productos.delete({ where: { id: imagenId } });

      const principal =
        restantes.find((item) => item.es_imagen_principal) ?? restantes[0];
      for (const [indice, restante] of restantes.entries()) {
        await tx.imagenes_productos.update({
          where: { id: restante.id },
          data: {
            orden_visualizacion: indice,
            es_imagen_principal: restante.id === principal?.id,
          },
        });
      }
      return actual;
    });
    await this.storage.eliminar([imagen.identificador_cloudinary]);
    return this.obtener(productoId, false);
  }
}