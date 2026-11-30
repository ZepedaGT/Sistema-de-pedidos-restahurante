import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import type { UsuarioSesion } from '../auth/auth.service';
import { CrearPedidoDto } from './dto/crear-pedido.dto';
import { ConsultaSeguimientoPedidoDto } from './dto/consulta-seguimiento-pedido.dto';
import { PedidosService } from './pedidos.service';

type RequestConUsuario = Request & { user: UsuarioSesion };
type RequestConUsuarioOpcional = Request & {
  user?: UsuarioSesion | null;
};

@ApiTags('pedidos')
@Controller('pedidos')
export class PedidosController {
  constructor(private pedidosService: PedidosService) {}

  @Post()
  @UseGuards(OptionalJwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } }) // 5 pedidos por minuto por IP
  @ApiOperation({
    summary: 'Crear pedido para usuario autenticado o invitado',
  })
  @ApiResponse({ status: 201, description: 'Pedido creado' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 401, description: 'Token de sesión inválido' })
  crear(@Body() dto: CrearPedidoDto, @Req() req: RequestConUsuarioOpcional) {
    return this.pedidosService.crear(dto, req.user ?? null);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Historial de pedidos del usuario autenticado' })
  misPedidosRaiz(@Req() req: RequestConUsuario) {
    return this.pedidosService.misPedidos(req.user.id);
  }

  @Get('mios')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Historial de pedidos del usuario con sesión' })
  misPedidosAlias(@Req() req: RequestConUsuario) {
    return this.pedidosService.misPedidos(req.user.id);
  }

  @Get('seguimiento')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Consultar pedido con número y token de seguimiento',
  })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado' })
  seguimiento(@Query() consulta: ConsultaSeguimientoPedidoDto) {
    return this.pedidosService.seguimiento(consulta.numero, consulta.token);
  }
}
