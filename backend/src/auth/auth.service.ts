import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { SupabaseAuthService } from './supabase-auth.service';
import type { Session, User } from '@supabase/supabase-js';

const ADMINISTRADOR_CORREO = 'dbaldogt@gmail.com';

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

type ErrorSupabase = {
  status?: number;
  code?: string;
  message?: string;
};

type DatosPerfilNuevo = {
  nombre?: string;
  imagen?: string | null;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly supabaseAuth: SupabaseAuthService,
  ) {}

  private normalizarCorreo(correo: string) {
    return correo.trim().toLowerCase();
  }

  private logSupabaseError(accion: string, error: ErrorSupabase) {
    this.logger.error(
      `Supabase ${accion}: ${error.code ?? 'sin código'} (${error.status ?? 'sin estado'}): ${error.message ?? 'sin detalle'}`,
    );
  }

  private manejarFalloRegistro(error: ErrorSupabase): never {
    this.logSupabaseError('registro rechazado', error);
    const code = error.code?.toLowerCase() ?? '';
    const message = error.message?.toLowerCase() ?? '';

    if (
      error.status === HttpStatus.TOO_MANY_REQUESTS ||
      code.includes('rate') ||
      code.includes('limit')
    ) {
      throw new HttpException(
        'No se pudo completar la solicitud. Intenta de nuevo más tarde.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (code.includes('weak_password') || message.includes('password')) {
      throw new BadRequestException(
        'No se pudo completar el registro. Revisa los datos enviados.',
      );
    }
    if (
      error.status === 422 ||
      code.includes('already') ||
      message.includes('already registered')
    ) {
      throw new ConflictException(
        'No se pudo crear la cuenta con los datos proporcionados.',
      );
    }
    if (error.status && error.status >= 500) {
      throw new ServiceUnavailableException(
        'No fue posible completar el registro en este momento.',
      );
    }

    throw new BadRequestException(
      'No se pudo completar el registro. Revisa los datos enviados.',
    );
  }

  private respuestaSesion(usuario: UsuarioSesion, session: Session) {
    return {
      usuario,
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: session.expires_at ?? null,
    };
  }

  async register(dto: RegisterDto) {
    const correo = this.normalizarCorreo(dto.correo);
    const usuarioExistente = await this.prisma.usuarios.findFirst({
      where: { correo: { equals: correo, mode: 'insensitive' } },
      select: { id: true },
    });

    if (usuarioExistente) {
      throw new ConflictException(
        'No se pudo crear la cuenta con los datos proporcionados.',
      );
    }

    const { data, error } = await this.supabaseAuth.signUp(
      correo,
      dto.password,
      dto.nombre.trim(),
      dto.foto,
    );

    if (error) this.manejarFalloRegistro(error);
    if (!data.user || !data.user.identities?.length) {
      throw new ConflictException(
        'No se pudo crear la cuenta con los datos proporcionados.',
      );
    }

    try {
      const usuario = await this.obtenerOCrearPerfil(data.user, {
        nombre: dto.nombre.trim(),
        imagen: dto.foto ?? null,
      });

      return {
        usuario,
        access_token: data.session?.access_token ?? null,
        refresh_token: data.session?.refresh_token ?? null,
        expires_at: data.session?.expires_at ?? null,
        requiere_confirmacion: data.session === null,
      };
    } catch (error) {
      try {
        await this.supabaseAuth.deleteUser(data.user.id);
      } catch (rollbackError) {
        this.logger.error(
          `Falló el rollback de Supabase para el usuario recién registrado (${data.user.id})`,
          rollbackError instanceof Error ? rollbackError.stack : undefined,
        );
        throw new InternalServerErrorException(
          'No se pudo completar el registro. Contacta al soporte si el problema continúa.',
        );
      }

      this.logger.error(
        'Falló la creación del perfil Prisma después del registro de Supabase',
        error instanceof Error ? error.stack : undefined,
      );
      throw new InternalServerErrorException(
        'No se pudo completar el registro. Intenta nuevamente.',
      );
    }
  }

  async login(dto: LoginDto) {
    const { data, error } = await this.supabaseAuth.signIn(
      this.normalizarCorreo(dto.correo),
      dto.password,
    );

    if (error) {
      this.logSupabaseError('inicio de sesión rechazado', error);
      if (error.status === HttpStatus.TOO_MANY_REQUESTS) {
        throw new HttpException(
          'No se pudo completar la solicitud. Intenta de nuevo más tarde.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      if (error.status && error.status >= 500) {
        throw new ServiceUnavailableException(
          'No fue posible iniciar sesión en este momento.',
        );
      }
      throw new UnauthorizedException('Credenciales inválidas.');
    }
    if (!data.user || !data.session) {
      throw new UnauthorizedException(
        'Credenciales inválidas o correo sin confirmar.',
      );
    }

    const usuario = await this.obtenerOCrearPerfil(data.user);
    return this.respuestaSesion(usuario, data.session);
  }

  async refresh(refreshToken: string) {
    const { data, error } =
      await this.supabaseAuth.refreshSession(refreshToken);
    if (error) {
      this.logSupabaseError('renovación de sesión rechazada', error);
      if (error.status === HttpStatus.TOO_MANY_REQUESTS) {
        throw new HttpException(
          'No se pudo completar la solicitud. Intenta de nuevo más tarde.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      if (error.status && error.status >= 500) {
        throw new ServiceUnavailableException(
          'No fue posible renovar la sesión en este momento.',
        );
      }
      throw new UnauthorizedException('Sesión inválida o expirada.');
    }
    if (!data.user || !data.session) {
      throw new UnauthorizedException('Sesión inválida o expirada.');
    }

    const usuario = await this.obtenerOCrearPerfil(data.user);
    return this.respuestaSesion(usuario, data.session);
  }

  async logout(accessToken: string, refreshToken: string) {
    const { error } = await this.supabaseAuth.signOut(
      accessToken,
      refreshToken,
    );
    if (error) {
      this.logSupabaseError('cierre de sesión rechazado', error);
      if (error.status === 401 || error.status === 403) {
        throw new UnauthorizedException('Sesión inválida.');
      }
      throw new ServiceUnavailableException(
        'No fue posible cerrar la sesión en este momento.',
      );
    }

    return {
      mensaje:
        'Sesión cerrada en Supabase. El access token seguirá siendo válido hasta que expire.',
    };
  }

  async usuarioDesdeAccessToken(
    accessToken: string,
  ): Promise<UsuarioSesion | null> {
    const authUser = await this.supabaseAuth.getUser(accessToken);
    if (!authUser) return null;

    return this.obtenerOCrearPerfil(authUser);
  }

  private metadataString(user: User, ...keys: string[]): string | undefined {
    for (const key of keys) {
      const value: unknown = user.user_metadata?.[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
    return undefined;
  }

  private async obtenerOCrearPerfil(
    authUser: User,
    datosPerfil: DatosPerfilNuevo = {},
  ): Promise<UsuarioSesion> {
    const correo = this.normalizarCorreo(authUser.email ?? '');
    if (!correo) {
      throw new UnauthorizedException('La cuenta no tiene un correo válido.');
    }

    let usuario: UsuarioSesion;
    try {
      usuario = await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`
          SELECT pg_advisory_xact_lock(hashtextextended(${correo}, 0))
        `;

        const vinculado = await tx.usuarios.findUnique({
          where: { auth_user_id: authUser.id },
          select: USUARIO_SELECT,
        });
        if (vinculado) return vinculado;

        if (authUser.email_confirmed_at) {
          const perfilExistente = await tx.usuarios.findFirst({
            where: { correo: { equals: correo, mode: 'insensitive' } },
            select: { id: true, auth_user_id: true },
          });
          if (perfilExistente) {
            if (
              perfilExistente.auth_user_id &&
              perfilExistente.auth_user_id !== authUser.id
            ) {
              throw new ConflictException(
                'No fue posible vincular el perfil con la cuenta autenticada.',
              );
            }

            return tx.usuarios.update({
              where: { id: perfilExistente.id },
              data: { auth_user_id: authUser.id },
              select: USUARIO_SELECT,
            });
          }
        }

        if (correo === ADMINISTRADOR_CORREO) {
          throw new ConflictException(
            'No fue posible vincular el perfil con la cuenta autenticada.',
          );
        }

        const nombre =
          datosPerfil.nombre ??
          this.metadataString(
            authUser,
            'nombre_completo',
            'full_name',
            'name',
          ) ??
          correo.split('@')[0];
        const imagen =
          datosPerfil.imagen ??
          this.metadataString(authUser, 'avatar_url', 'picture') ??
          null;

        return tx.usuarios.create({
          data: {
            auth_user_id: authUser.id,
            nombre_completo: nombre.slice(0, 160),
            correo,
            imagen_perfil: imagen,
            rol: 'CLIENTE',
          },
          select: USUARIO_SELECT,
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const concurrente = await this.prisma.usuarios.findUnique({
          where: { auth_user_id: authUser.id },
          select: USUARIO_SELECT,
        });
        if (concurrente) usuario = concurrente;
        else throw error;
      } else {
        throw error;
      }
    }

    if (!usuario.esta_activo) {
      throw new ForbiddenException('La cuenta está desactivada.');
    }
    return usuario;
  }
}
