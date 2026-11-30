import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ProductosController } from './productos.controller';
import { ProductosAdminController } from './productos-admin.controller';
import { ProductosService } from './productos.service';
import { StorageService } from '../storage.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [ProductosController, ProductosAdminController],
  providers: [ProductosService, StorageService],
  exports: [ProductosService],
})
export class ProductosModule {}