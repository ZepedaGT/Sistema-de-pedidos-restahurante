import { BadRequestException } from '@nestjs/common';
import { StorageService } from './storage.service';

const PEDIDO_ID = '95e8a739-f3f8-4072-9dd4-2083cfe20a8c';

describe('StorageService boleta validation', () => {
  const storage = new StorageService();

  it('rejects unsupported image types', async () => {
    const archivo = {
      mimetype: 'image/gif',
      size: 6,
      buffer: Buffer.from('GIF89a'),
    } as Express.Multer.File;

    await expect(
      storage.subirBoleta(PEDIDO_ID, archivo),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a spoofed image MIME type when the file signature does not match', async () => {
    const archivo = {
      mimetype: 'image/png',
      size: 8,
      buffer: Buffer.from('not a png'),
    } as Express.Multer.File;

    await expect(
      storage.subirBoleta(PEDIDO_ID, archivo),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects images over 5 MB', async () => {
    const buffer = Buffer.alloc(5 * 1024 * 1024 + 1);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buffer);
    const archivo = {
      mimetype: 'image/png',
      size: buffer.length,
      buffer,
    } as Express.Multer.File;

    await expect(
      storage.subirBoleta(PEDIDO_ID, archivo),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
