import {
  Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post,
  Query, Req, UploadedFiles, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import type { UsuarioSesion } from '../auth/auth.service';
import { ProductosService } from './productos.service';
import { CrearProductoDto } from './dto/crear-producto.dto';
import { ActualizarProductoDto } from './dto/actualizar-producto.dto';
import { ConsultaProductosDto } from './dto/consulta-productos.dto';
import { AjustarStockDto } from './dto/ajustar-stock.dto';
import { ReordenarImagenesDto } from './dto/reordenar-imagenes.dto';

@ApiTags('Admin · Productos')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
@Controller('admin/productos')
export class ProductosAdminController {
  constructor(private readonly productos: ProductosService) {}

  @Get()
  listar(@Query() consulta: ConsultaProductosDto) {
    return this.productos.listar(consulta, false);
  }

  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string) {
    return this.productos.obtener(id, false);
  }

  @Post()
  crear(@Body() dto: CrearProductoDto) {
    return this.productos.crear(dto);
  }

  @Patch(':id')
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarProductoDto) {
    return this.productos.actualizar(id, dto);
  }

  @Delete(':id')
  desactivar(@Param('id', ParseUUIDPipe) id: string) {
    return this.productos.desactivar(id);
  }

  @Post(':id/stock')
  ajustarStock(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AjustarStockDto,
    @Req() req: Request & { user: UsuarioSesion },
  ) {
    return this.productos.ajustarStock(id, dto, req.user.id);
  }

  @Post(':id/imagenes')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { imagenes: { type: 'array', items: { type: 'string', format: 'binary' } } },
    },
  })
  @UseInterceptors(
    FilesInterceptor('imagenes', 8, {
      storage: memoryStorage(),
      limits: { files: 8, fileSize: 5 * 1024 * 1024 },
    }),
  )
  subirImagenes(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFiles() imagenes: Express.Multer.File[],
  ) {
    return this.productos.agregarImagenes(id, imagenes);
  }

  @Patch(':id/imagenes/orden')
  reordenarImagenes(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReordenarImagenesDto,
  ) {
    return this.productos.reordenarImagenes(id, dto.orden);
  }

  @Patch(':id/imagenes/:imagenId/principal')
  marcarPrincipal(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('imagenId', ParseUUIDPipe) imagenId: string,
  ) {
    return this.productos.marcarPrincipal(id, imagenId);
  }

  @Delete(':id/imagenes/:imagenId')
  eliminarImagen(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('imagenId', ParseUUIDPipe) imagenId: string,
  ) {
    return this.productos.eliminarImagen(id, imagenId);
  }
}