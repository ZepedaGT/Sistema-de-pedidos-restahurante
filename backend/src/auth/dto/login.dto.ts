import { IsEmail, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'juan@correo.com' })
  @IsEmail()
  @MaxLength(255)
  correo!: string;

  @ApiProperty({ example: '123456' })
  @IsNotEmpty()
  password!: string;
}
