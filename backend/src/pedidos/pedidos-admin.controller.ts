import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { ConsultaAdminPedidosDto } from './dto/consulta-admin-pedidos.dto';
import { PedidosService } from './pedidos.service';

@ApiTags('Admin · Pedidos')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
@Controller('admin/pedidos')
export class PedidosAdminController {
  constructor(private readonly pedidos: PedidosService) {}

  @Get()
  listar(@Query() consulta: ConsultaAdminPedidosDto) {
    return this.pedidos.listarAdmin(consulta);
  }
}
