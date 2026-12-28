import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type { UsuarioSesion } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { ConsultaAdminPedidosDto } from './dto/consulta-admin-pedidos.dto';
import { ActualizarEstadoPagoDto } from './dto/actualizar-estado-pago.dto';
import { ActualizarEstadoPedidoDto } from './dto/actualizar-estado-pedido.dto';
import { PedidosService } from './pedidos.service';

type RequestConUsuario = Request & { user: UsuarioSesion };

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

  @Patch(':id/pago')
  actualizarEstadoPago(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarEstadoPagoDto,
  ) {
    return this.pedidos.actualizarEstadoPago(id, dto.estado_pago);
  }

  @Patch(':id/estado')
  actualizarEstado(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarEstadoPedidoDto,
    @Req() req: RequestConUsuario,
  ) {
    return this.pedidos.actualizarEstadoPedido(id, dto.estado, req.user.id);
  }
}
