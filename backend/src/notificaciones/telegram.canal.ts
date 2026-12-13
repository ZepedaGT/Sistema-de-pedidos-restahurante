import type { AvisoPedido } from './aviso-pedido';
import type { AvisoBoleta } from './aviso-pedido';
import type { CanalNotificacion } from './canal-notificacion';

export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatearMonto(monto: number): string {
  return `Q ${monto.toFixed(2)}`;
}

export class TelegramCanal implements CanalNotificacion {
  constructor(
    private readonly token = process.env.TELEGRAM_BOT_TOKEN,
    private readonly chatId = process.env.TELEGRAM_CHAT_ID,
  ) {
    if (!this.token) {
      throw new Error(
        'Falta TELEGRAM_BOT_TOKEN para el canal de notificaciones Telegram.',
      );
    }
    if (!this.chatId) {
      throw new Error(
        'Falta TELEGRAM_CHAT_ID para el canal de notificaciones Telegram.',
      );
    }
  }

  async enviar(aviso: AvisoPedido): Promise<void> {
    const hora = new Date(aviso.fecha).toLocaleString('es-GT', {
      timeZone: 'America/Guatemala',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const lineasItems = aviso.items
      .map(
        (item) =>
          `${item.cantidad} × ${escaparHtml(item.nombre)} — ${formatearMonto(item.subtotal)}`,
      )
      .join('\n');
    const referencias = aviso.entrega.referencias
      ? `\n<b>Referencias:</b> ${escaparHtml(aviso.entrega.referencias)}`
      : '';
    const mensaje = [
      `🛎 <b>Nuevo pedido ${escaparHtml(aviso.numero_pedido)}</b>`,
      `<b>Hora:</b> ${escaparHtml(hora)}`,
      `<b>Cliente:</b> ${escaparHtml(aviso.cliente.nombre)}`,
      `<b>Teléfono:</b> ${escaparHtml(aviso.cliente.telefono)}`,
      `<b>Entrega:</b> ${escaparHtml(aviso.entrega.direccion)}, ${escaparHtml(aviso.entrega.municipio)}, ${escaparHtml(aviso.entrega.departamento)}${referencias}`,
      `<b>Pago:</b> ${escaparHtml(aviso.pago.metodo)}`,
      lineasItems,
      `<b>Total:</b> ${formatearMonto(aviso.pago.total)}`,
      `<b>Panel:</b> ${escaparHtml(aviso.url_panel)}`,
    ].join('\n');

    let response: Response;
    try {
      response = await fetch(
        `https://api.telegram.org/bot${this.token}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: this.chatId,
            text: mensaje,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
          }),
          signal: AbortSignal.timeout(5000),
        },
      );
    } catch {
      throw new Error('No fue posible enviar el aviso por Telegram.');
    }

    if (!response.ok) {
      throw new Error(`Telegram rechazó el aviso (HTTP ${response.status}).`);
    }
  }

  async enviarBoleta(aviso: AvisoBoleta): Promise<void> {
    const caption = [
      '<b>Nueva boleta de transferencia</b>',
      `<b>Pedido:</b> ${escaparHtml(aviso.numero_pedido)}`,
      `<b>Cliente:</b> ${escaparHtml(aviso.nombre_cliente)}`,
      `<b>Total:</b> ${formatearMonto(aviso.total)}`,
    ].join('\n');

    let response: Response;
    try {
      response = await fetch(
        `https://api.telegram.org/bot${this.token}/sendPhoto`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: this.chatId,
            photo: aviso.url,
            caption,
            parse_mode: 'HTML',
          }),
          signal: AbortSignal.timeout(5000),
        },
      );
    } catch {
      throw new Error('No fue posible enviar la boleta por Telegram.');
    }

    if (!response.ok) {
      throw new Error(`Telegram rechazó la boleta (HTTP ${response.status}).`);
    }
  }
}
