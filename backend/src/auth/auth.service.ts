import {
  BadRequestException,
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { SupabaseAuthService } from './supabase-auth.service';
import type { User } from '@supabase/supabase-js';

export const USUARIO_SELECT = {
  id: true,
  nombre_completo: true,
  correo: true,
  imagen_perfil: true,
  rol: true,
  esta_activo: true,
} satisfies Prisma.usuariosSelect;

export type UsuarioSesion = Prisma.usuariosGetPayload<{
  select: typeof USUARIO_SELECT;
}>;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly supabaseAuth: SupabaseAuthService,
  ) {}

  private normalizarCorreo(correo: string) {
    return correo.trim().toLowerCase();
  }

  async register(dto: RegisterDto) {
    const correo = this.normalizarCorreo(dto.correo);

    const usuarioExistente = await this.prisma.usuarios.findFirst({
      where: { correo: { equals: correo, mode: 'insensitive' } },
    });

    if (usuarioExistente) {
      throw new ConflictException('Ya existe un usuario con este correo');
    }

    const { data, error } = await this.supabaseAuth.signUp(
      correo,
      dto.password,
      dto.nombre.trim(),
    );

    if (error) {
      if (error.status === 422) {
        throw new ConflictException('Ya existe una cuenta con este correo');
      }
      throw new BadRequestException('Supabase Auth rechazó el registro');
    }

    if (!data.user || data.user.identities?.length === 0) {
      throw new ConflictException('Ya existe una cuenta con este correo');
    }

    const usuario = await this.prisma.usuarios.create({
      data: {
        id: data.user.id,
        nombre_completo: dto.nombre.trim(),
        correo: this.normalizarCorreo(data.user.email ?? correo),
        imagen_perfil: dto.foto ?? null,
      },
      select: USUARIO_SELECT,
    });

    return {
      usuario,
      access_token: data.session?.access_token ?? null,
      requiere_confirmacion: data.session === null,
    };
  }

  async login(dto: LoginDto) {
    const { data, error } = await this.supabaseAuth.signIn(
      this.normalizarCorreo(dto.correo),
      dto.password,
    );

    if (error || !data.user || !data.session) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const usuario = await this.obtenerOCrearPerfil(
      data.user,
      data.user.email ?? this.normalizarCorreo(dto.correo),
    );

    return { usuario, access_token: data.session.access_token };
  }

  async usuarioDesdeAccessToken(
    accessToken: string,
  ): Promise<UsuarioSesion | null> {
    const authUser = await this.supabaseAuth.getUser(accessToken);
    if (!authUser) return null;

    return this.obtenerOCrearPerfil(authUser, authUser.email ?? '');
  }

  private async obtenerOCrearPerfil(
    authUser: User,
    correoOriginal: string,
  ): Promise<UsuarioSesion> {
    const existente = await this.prisma.usuarios.findUnique({
      where: { id: authUser.id },
      select: USUARIO_SELECT,
    });

    if (existente) {
      if (!existente.esta_activo) {
        throw new UnauthorizedException('Usuario inactivo');
      }
      return existente;
    }

    const correo = this.normalizarCorreo(correoOriginal);
    if (!correo) {
      throw new UnauthorizedException('La cuenta no tiene un correo válido');
    }

    const perfilConCorreo = await this.prisma.usuarios.findFirst({
      where: { correo: { equals: correo, mode: 'insensitive' } },
      select: { id: true },
    });

    if (perfilConCorreo) {
      throw new ConflictException(
        'El perfil existente no está vinculado a esta cuenta de Supabase Auth',
      );
    }

    const nombreMetadata: unknown = authUser.user_metadata?.nombre_completo;
    const nombre =
      typeof nombreMetadata === 'string' && nombreMetadata.trim()
        ? nombreMetadata.trim()
        : correo.split('@')[0];

    return this.prisma.usuarios.create({
      data: {
        id: authUser.id,
        nombre_completo: nombre,
        correo,
      },
      select: USUARIO_SELECT,
    });
  }
}
