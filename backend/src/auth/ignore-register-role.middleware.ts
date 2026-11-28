import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class IgnoreRegisterRoleMiddleware implements NestMiddleware {
  use(request: Request, _response: Response, next: NextFunction) {
    const body: unknown = request.body;
    if (body && typeof body === 'object' && !Array.isArray(body)) {
      delete (body as Record<string, unknown>).rol;
    }

    next();
  }
}
