import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { rol_usuario } from '@prisma/client';
import type { UsuarioSesion } from './auth.service';
import { ROLES_KEY } from './roles.decorator';

type RequestWithUser = {
  user?: UsuarioSesion | null;
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<rol_usuario[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles?.length) return true;

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    if (!request.user) throw new UnauthorizedException('Sesión inválida.');
    if (!roles.includes(request.user.rol)) {
      throw new ForbiddenException('No tienes permisos para esta operación.');
    }
    return true;
  }
}
