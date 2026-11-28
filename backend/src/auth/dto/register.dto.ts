import {
  IsString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform, type TransformFnParams } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function normalizeEmail(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class RegisterDto {
  @ApiProperty({ example: 'Juan Pérez' })
  @Transform(({ value }: TransformFnParams) => trimString(value))
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(160)
  nombre!: string;

  @ApiProperty({ example: 'juan@correo.com' })
  @Transform(({ value }: TransformFnParams) => normalizeEmail(value))
  @IsString()
  @IsEmail()
  @MaxLength(255)
  correo!: string;

  @ApiProperty({ example: 'UnaClaveSegura123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiPropertyOptional({ example: 'https://miapp.com/fotos/user1.jpg' })
  @IsOptional()
  @IsString()
  foto?: string;
}
