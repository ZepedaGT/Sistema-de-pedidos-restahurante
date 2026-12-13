import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class GuardarDireccionDto {
  @ApiPropertyOptional({ example: 'Casa' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Transform(trim)
  nombre_referencia?: string;

  @ApiProperty({ example: '12 calle 3-45, zona 10' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  @Transform(trim)
  direccion_completa!: string;

  @ApiPropertyOptional({ example: 'Casa con portón negro' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(trim)
  referencias_adicionales?: string;

  @ApiProperty({ example: '50233330000' })
  @Matches(/^(?=(?:\D*\d){8,20}\D*$)[0-9+\-\s]{8,30}$/, {
    message: 'El teléfono debe tener entre 8 y 20 dígitos',
  })
  @Transform(trim)
  telefono_contacto!: string;
}
