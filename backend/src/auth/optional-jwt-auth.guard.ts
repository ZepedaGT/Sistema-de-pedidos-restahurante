import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { AuthRequest } from './jwt-auth.guard';

/** Solo permite la ausencia del token; los tokens inválidos se rechazan. */
@Injectable()
export class OptionalJwtAuthGuard extends JwtAuthGuard {
  constructor(authService: AuthService) {
    super(authService);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const authorization = request.headers.authorization;
    if (authorization === undefined) {
      request.user = null;
      return true;
    }

    if (!/^Bearer\s+\S+$/i.test(authorization)) {
      throw new UnauthorizedException('El token de sesión no es válido.');
    }

    const usuario = await this.autenticar(request);
    if (!usuario) {
      throw new UnauthorizedException('El token de sesión no es válido.');
    }

    request.user = usuario;
    return true;
  }
}
