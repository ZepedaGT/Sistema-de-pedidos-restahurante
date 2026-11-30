import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class AjustarStockDto {
  @ApiProperty({ enum: ['ENTRADA', 'SALIDA'] })
  @IsIn(['ENTRADA', 'SALIDA'])
  tipo_movimiento!: 'ENTRADA' | 'SALIDA';

  @ApiProperty({ example: 10 })
  @Type(() => Number) @IsInt() @Min(1) @Max(1000000)
  cantidad!: number;

  @ApiPropertyOptional({ example: 'Compra a proveedor' })
  @IsOptional() @IsString() @MaxLength(500)
  motivo?: string;
}