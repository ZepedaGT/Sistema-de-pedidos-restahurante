import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'Juan Pérez' })
  @IsNotEmpty()
  @MaxLength(160)
  nombre!: string;

  @ApiProperty({ example: 'juan@correo.com' })
  @IsEmail()
  @MaxLength(255)
  correo!: string;

  @ApiProperty({ example: '123456', minLength: 6 })
  @MinLength(6)
  @MaxLength(72)
  password!: string;

  @ApiPropertyOptional({ example: 'https://miapp.com/fotos/user1.jpg' })
  @IsOptional()
  foto?: string;
}
