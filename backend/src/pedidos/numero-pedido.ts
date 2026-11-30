import { randomInt } from 'crypto';

const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generarNumeroPedido(longitud = 4): string {
  if (!Number.isInteger(longitud) || longitud < 1) {
    throw new RangeError('La longitud debe ser un entero positivo.');
  }

  return Array.from(
    { length: longitud },
    () => ALFABETO[randomInt(0, ALFABETO.length)],
  ).join('');
}
