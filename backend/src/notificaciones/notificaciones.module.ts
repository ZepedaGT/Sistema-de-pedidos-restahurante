import { Module, type Provider } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CANAL_NOTIFICACION } from './canal-notificacion';
import { NotificacionesService } from './notificaciones.service';
import { TelegramCanal } from './telegram.canal';

const canalNotificacionProvider: Provider = {
  provide: CANAL_NOTIFICACION,
  useFactory: () => {
    const canal = process.env.NOTIFICACIONES_CANAL?.trim().toLowerCase();
    switch (canal || 'telegram') {
      case 'telegram':
        return new TelegramCanal();
      case 'ninguno':
        return {
          enviar: () => Promise.resolve(),
          enviarBoleta: () => Promise.resolve(),
        };
      default:
        throw new Error(
          `NOTIFICACIONES_CANAL no reconocido: "${canal}". Valores válidos: telegram, ninguno.`,
        );
    }
  },
};

@Module({
  imports: [PrismaModule],
  providers: [canalNotificacionProvider, NotificacionesService],
  exports: [NotificacionesService],
})
export class NotificacionesModule {}
