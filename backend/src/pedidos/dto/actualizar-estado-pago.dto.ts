import { IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ActualizarEstadoPagoDto {
  @ApiProperty({ enum: ['PENDIENTE', 'CANCELADO'] })
  @IsIn(['PENDIENTE', 'CANCELADO'])
  estado_pago!: 'PENDIENTE' | 'CANCELADO';
}
