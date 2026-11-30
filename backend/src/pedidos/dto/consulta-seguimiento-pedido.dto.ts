import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

const normalizarNumero = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

export class ConsultaSeguimientoPedidoDto {
  @ApiProperty({ example: 'ABCD' })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  @Transform(normalizarNumero)
  numero!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  token!: string;
}
