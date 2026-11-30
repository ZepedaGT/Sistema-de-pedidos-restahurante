import {
  ArrayMaxSize,
  ArrayMinSize,
  Allow,
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  MinLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { metodo_pago } from '@prisma/client';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const normalizarCorreo = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class ItemPedidoDto {
  @ApiProperty({ example: 'f5f0f3ae-a8e3-4f69-9365-a989a9eb7c52' })
  @IsUUID()
  producto_id!: string;

  @ApiProperty({ example: 2, minimum: 1, maximum: 50 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  cantidad!: number;

  @Allow()
  precio?: unknown;

  @Allow()
  precio_unitario?: unknown;

  @Allow()
  subtotal?: unknown;

  @Allow()
  total?: unknown;

  @Allow()
  descuento?: unknown;
}

export class CrearPedidoDto {
  @Allow()
  precio?: unknown;

  @Allow()
  subtotal?: unknown;

  @Allow()
  total?: unknown;

  @Allow()
  descuento?: unknown;

  @ApiPropertyOptional({ example: 'Ana García' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  @Transform(trim)
  nombre_cliente?: string;

  @ApiPropertyOptional({ example: 'ana@example.com' })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  @Transform(normalizarCorreo)
  correo_cliente?: string;

  @ApiPropertyOptional({ example: '48df5979-29bf-4c0a-a73a-0f943c250b01' })
  @IsOptional()
  @IsUUID()
  direccion_id?: string;

  @ApiPropertyOptional({ example: '1c6a82df-ffbd-427e-bb4d-99383f5d399f' })
  @IsOptional()
  @IsUUID()
  horario_entrega_id?: string;

  @ApiPropertyOptional({ example: 'Guatemala' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(trim)
  departamento_entrega?: string;

  @ApiPropertyOptional({ example: 'Ciudad de Guatemala' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Transform(trim)
  municipio_entrega?: string;

  @ApiPropertyOptional({ example: '12 calle 3-45, zona 10' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @Transform(trim)
  direccion_entrega?: string;

  @ApiPropertyOptional({ example: '50233330000' })
  @IsOptional()
  @Matches(/^(?=(?:\D*\d){8,20}\D*$)[0-9+\-\s]{8,30}$/, {
    message: 'El teléfono debe tener entre 8 y 20 dígitos',
  })
  @Transform(trim)
  telefono_entrega?: string;

  @ApiPropertyOptional({ example: 'Casa con portón negro' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(trim)
  referencias_entrega?: string;

  @ApiProperty({ enum: metodo_pago, example: metodo_pago.EFECTIVO })
  @IsEnum(metodo_pago)
  metodo_pago!: metodo_pago;

  @ApiPropertyOptional({ example: 'Tocar el timbre dos veces' })
  @IsOptional()
  @IsString()
  @Transform(trim)
  observaciones?: string;

  @ApiProperty({ type: [ItemPedidoDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ItemPedidoDto)
  items!: ItemPedidoDto[];
}
