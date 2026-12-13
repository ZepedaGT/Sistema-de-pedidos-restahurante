import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiResponse } from 'cloudinary';

const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

// No basta con confiar en el mimetype del cliente: se revisa la firma real del archivo.
function firmaValida(buf: Buffer, mime: string): boolean {
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return buf
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mime === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private configurado = false;

  private configurar() {
    if (this.configurado) return;
    const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
    const api_key = process.env.CLOUDINARY_API_KEY;
    const api_secret = process.env.CLOUDINARY_API_SECRET;
    if (!cloud_name || !api_key || !api_secret) {
      throw new ServiceUnavailableException(
        'El almacenamiento de imágenes no está configurado.',
      );
    }
    cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
    this.configurado = true;
  }

  async subir(productoId: string, archivo: Express.Multer.File) {
    this.validarArchivo(archivo);
    const folder = `${process.env.CLOUDINARY_FOLDER ?? 'productos'}/${productoId}`;
    return this.subirValidado(archivo, folder);
  }

  async subirBoleta(pedidoId: string, archivo: Express.Multer.File) {
    this.validarArchivo(archivo);
    const publicId = `boleta-${pedidoId}-${randomUUID()}`;
    return this.subirValidado(archivo, 'Boletas', publicId);
  }

  urlTemporalBoleta(publicId: string, secureUrl: string) {
    this.configurar();
    const ruta = new URL(secureUrl).pathname;
    const formato = ruta.slice(ruta.lastIndexOf('.') + 1).toLowerCase();
    if (!['jpg', 'jpeg', 'png', 'webp'].includes(formato)) {
      throw new ServiceUnavailableException(
        'No se pudo determinar el formato del comprobante.',
      );
    }
    return cloudinary.utils.private_download_url(publicId, formato, {
      resource_type: 'image',
      type: 'authenticated',
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
    });
  }

  private validarArchivo(archivo: Express.Multer.File) {
    if (
      !archivo?.buffer ||
      !TIPOS_PERMITIDOS.includes(archivo.mimetype) ||
      !firmaValida(archivo.buffer, archivo.mimetype)
    ) {
      throw new BadRequestException(
        'Solo se permiten imágenes JPG, PNG o WEBP válidas.',
      );
    }
    if (archivo.size > MAX_BYTES || archivo.buffer.length > MAX_BYTES) {
      throw new BadRequestException('Cada imagen debe pesar máximo 5 MB.');
    }
  }

  private async subirValidado(
    archivo: Express.Multer.File,
    folder: string,
    publicId?: string,
  ) {
    this.configurar();

    try {
      const resultado = await new Promise<UploadApiResponse>(
        (resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder,
              ...(publicId ? { public_id: publicId, overwrite: false } : {}),
              ...(publicId ? { type: 'authenticated' as const } : {}),
              resource_type: 'image',
            },
            (error, result) => {
              if (error || !result) {
                reject(
                  error instanceof Error
                    ? error
                    : new Error('Cloudinary no devolvió resultado'),
                );
                return;
              }
              resolve(result);
            },
          );
          stream.end(archivo.buffer);
        },
      );
      // path = public_id → se guarda en identificador_cloudinary
      return { url: resultado.secure_url, path: resultado.public_id };
    } catch (error) {
      this.logger.error(
        `Cloudinary rechazó la subida: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new ServiceUnavailableException('No se pudo subir la imagen.');
    }
  }

  async eliminar(publicIds: string[]) {
    if (!publicIds.length) return;
    try {
      this.configurar();
      await Promise.all(
        publicIds.map((id) =>
          cloudinary.uploader.destroy(id, { resource_type: 'image' }),
        ),
      );
    } catch (error) {
      // No debe romper la operación del admin; solo se registra.
      this.logger.error(
        `No se pudieron borrar imágenes en Cloudinary: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
