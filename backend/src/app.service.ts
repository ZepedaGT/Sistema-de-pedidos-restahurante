import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): { ok: true } {
    return { ok: true };
  }
}
