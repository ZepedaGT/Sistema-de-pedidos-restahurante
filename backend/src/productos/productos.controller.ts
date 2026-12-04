import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ProductosService } from './productos.service';
import { ConsultaProductosDto } from './dto/consulta-productos.dto';

@ApiTags('Catálogo')
@Controller('productos')
export class ProductosController {
  constructor(private readonly productos: ProductosService) {}

  @Get()
  listar(@Query() consulta: ConsultaProductosDto) {
    return this.productos.listar(consulta, true);
  }

  @Get(':id')
  obtener(@Param('id', ParseUUIDPipe) id: string) {
    return this.productos.obtener(id, true);
  }
}