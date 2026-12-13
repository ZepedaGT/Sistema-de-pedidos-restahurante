import type { AvisoPedido } from './aviso-pedido';

export interface CanalNotificacion {
  enviar(aviso: AvisoPedido): Promise<void>;
}

export const CANAL_NOTIFICACION = Symbol('CANAL_NOTIFICACION');
