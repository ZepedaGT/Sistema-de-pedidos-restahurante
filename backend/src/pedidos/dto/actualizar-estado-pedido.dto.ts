import { IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ActualizarEstadoPedidoDto {
  @ApiProperty({ enum: ['PENDIENTE', 'PREPARANDO', 'EN_CAMINO', 'ENTREGADO'] })
  @IsIn(['PENDIENTE', 'PREPARANDO', 'EN_CAMINO', 'ENTREGADO'])
  estado!: 'PENDIENTE' | 'PREPARANDO' | 'EN_CAMINO' | 'ENTREGADO';
}
