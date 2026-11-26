import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { AuthRequest } from './jwt-auth.guard';

/**
 * Si no hay token o no es válido, deja pasar con req.user = null.
 */
@Injectable()
export class OptionalJwtAuthGuard extends JwtAuthGuard {
  constructor(authService: AuthService) {
    super(authService);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    request.user = await this.autenticar(request);
    return true;
  }
}
