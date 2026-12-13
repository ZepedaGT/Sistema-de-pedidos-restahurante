import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { NotificacionesModule } from '../notificaciones/notificaciones.module';
import { StorageService } from '../storage.service';
import { PedidosController } from './pedidos.controller';
import { PedidosAdminController } from './pedidos-admin.controller';
import { PedidosService } from './pedidos.service';

@Module({
  imports: [AuthModule, PrismaModule, NotificacionesModule],
  controllers: [PedidosController, PedidosAdminController],
  providers: [PedidosService, StorageService],
})
export class PedidosModule {}
