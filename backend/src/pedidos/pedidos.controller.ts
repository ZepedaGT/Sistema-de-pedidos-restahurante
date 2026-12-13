import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import type { UsuarioSesion } from '../auth/auth.service';
import { CrearPedidoDto } from './dto/crear-pedido.dto';
import { ConsultaSeguimientoPedidoDto } from './dto/consulta-seguimiento-pedido.dto';
import { GuardarDireccionDto } from './dto/guardar-direccion.dto';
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

  @Get('direcciones')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Listar direcciones guardadas del usuario' })
  listarDirecciones(@Req() req: RequestConUsuario) {
    return this.pedidosService.listarDirecciones(req.user.id);
  }

  @Post('direcciones')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Guardar una dirección (máximo tres)' })
  guardarDireccion(
    @Body() dto: GuardarDireccionDto,
    @Req() req: RequestConUsuario,
  ) {
    return this.pedidosService.guardarDireccion(req.user.id, dto);
  }

  @Delete('direcciones/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Eliminar una dirección propia' })
  eliminarDireccion(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestConUsuario,
  ) {
    return this.pedidosService.eliminarDireccion(req.user.id, id);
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

  @Post(':id/boleta')
  @UseGuards(OptionalJwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('comprobante', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        comprobante: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({
    summary: 'Adjuntar una boleta a un pedido propio por transferencia',
  })
  subirComprobante(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() archivo: Express.Multer.File | undefined,
    @Headers('x-order-token') tokenSeguimiento: string | undefined,
    @Req() req: RequestConUsuarioOpcional,
  ) {
    return this.pedidosService.subirComprobante(
      id,
      req.user ?? null,
      tokenSeguimiento,
      archivo,
    );
  }

  @Get(':id/boleta')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Consultar la boleta de un pedido propio' })
  obtenerComprobante(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('x-order-token') tokenSeguimiento: string | undefined,
    @Req() req: RequestConUsuarioOpcional,
  ) {
    return this.pedidosService.obtenerComprobante(
      id,
      req.user ?? null,
      tokenSeguimiento,
    );
  }
}
