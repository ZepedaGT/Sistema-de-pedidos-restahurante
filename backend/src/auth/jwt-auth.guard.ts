import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import type { UsuarioSesion } from './auth.service';

export interface AuthRequest {
  headers: { authorization?: string };
  user?: UsuarioSesion | null;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(protected readonly authService: AuthService) {}

  protected async autenticar(request: AuthRequest) {
    const authorization = request.headers.authorization;
    const match = authorization?.match(/^Bearer\s+(.+)$/i);
    if (!match) return null;

    return this.authService.usuarioDesdeAccessToken(match[1]);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const usuario = await this.autenticar(request);

    if (!usuario) {
      throw new UnauthorizedException('Sesión inválida o no enviada');
    }

    request.user = usuario;
    return true;
  }
}
