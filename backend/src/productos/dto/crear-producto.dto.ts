import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { estado_producto } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum, IsInt, IsNumber, IsOptional, IsString, IsUUID,
  Max, MaxLength, Min, MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CrearProductoDto {
  @ApiProperty({ example: 'PIZZA-001' })
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(80)
  codigo_producto!: string;

  @ApiProperty({ example: 'Pizza Margarita' })
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(180)
  nombre!: string;

  @ApiPropertyOptional()
  @IsOptional() @Transform(trim) @IsString() @MaxLength(2000)
  descripcion?: string;

  @ApiProperty({ example: 55.5 })
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999)
  precio!: number;

  @ApiPropertyOptional({ example: 20, default: 0 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0)
  existencia?: number;

  @ApiPropertyOptional({ enum: estado_producto })
  @IsOptional() @IsEnum(estado_producto)
  estado?: estado_producto;

  @ApiPropertyOptional()
  @IsOptional() @IsUUID()
  categoria_id?: string;
}