import { ApiPropertyOptional } from '@nestjs/swagger';
import { estado_producto } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class ConsultaProductosDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100)
  buscar?: string;

  @ApiPropertyOptional() @IsOptional() @IsUUID()
  categoria_id?: string;

  @ApiPropertyOptional({ enum: estado_producto, description: 'Solo aplica en /admin' })
  @IsOptional() @IsEnum(estado_producto)
  estado?: estado_producto;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  pagina?: number;

  @ApiPropertyOptional({ default: 12 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  limite?: number;
}