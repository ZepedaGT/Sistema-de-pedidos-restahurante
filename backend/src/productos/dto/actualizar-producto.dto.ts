import { OmitType, PartialType } from '@nestjs/swagger';
import { CrearProductoDto } from './crear-producto.dto';

// La existencia solo cambia con /stock para dejar historial de movimientos.
export class ActualizarProductoDto extends PartialType(
  OmitType(CrearProductoDto, ['existencia'] as const),
) {}