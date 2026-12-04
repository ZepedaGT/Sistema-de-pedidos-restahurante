import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PedidosController } from './pedidos.controller';
import { PedidosAdminController } from './pedidos-admin.controller';
import { PedidosService } from './pedidos.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [PedidosController, PedidosAdminController],
  providers: [PedidosService],
})
export class PedidosModule {}
