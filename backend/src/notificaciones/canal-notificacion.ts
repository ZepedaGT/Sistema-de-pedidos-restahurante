import type { AvisoPedido } from './aviso-pedido';
import type { AvisoBoleta } from './aviso-pedido';

export interface CanalNotificacion {
  enviar(aviso: AvisoPedido): Promise<void>;
  enviarBoleta(aviso: AvisoBoleta): Promise<void>;
}

export const CANAL_NOTIFICACION = Symbol('CANAL_NOTIFICACION');
