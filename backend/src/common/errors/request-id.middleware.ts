import { randomUUID } from 'crypto';
import type { NextFunction, Request, Response } from 'express';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[12][0-9a-f]{3}[0-9a-f]{12}$/i;

export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const entrante = req.headers['x-request-id'];
  const valor = typeof entrante === 'string' ? entrante : '';
  const requestId = UUID_REGEX.test(valor) ? valor : randomUUID();

  (req as Request & { requestId: string }).requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}
