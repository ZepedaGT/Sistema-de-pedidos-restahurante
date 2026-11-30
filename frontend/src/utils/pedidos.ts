export function codigoPedido(numero: string): string {
  return numero.length <= 8 ? numero : numero.slice(-5).toUpperCase();
}

export function fechaHora(fecha: string | Date): string {
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: "America/Guatemala",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(fecha));
}
