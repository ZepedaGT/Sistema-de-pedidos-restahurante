import { ApiPropertyOptional } from '@nestjs/swagger';
import { estado_pedido } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';

export class ConsultaAdminPedidosDto {
  @ApiPropertyOptional({ enum: estado_pedido })
  @IsOptional()
  @IsEnum(estado_pedido)
  estado?: estado_pedido;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pagina?: number;

  @ApiPropertyOptional({ default: 15, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limite?: number;
}
