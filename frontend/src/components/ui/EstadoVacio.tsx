import type { ReactNode } from "react";

interface EstadoVacioProps {
  titulo: string;
  mensaje?: string;
  accion?: ReactNode;
}

export function EstadoVacio({ titulo, mensaje, accion }: EstadoVacioProps) {
  return (
    <div className="empty-state empty-state--compact estado-vacio" role="status">
      <h2>{titulo}</h2>
      {mensaje && <p>{mensaje}</p>}
      {accion && <div className="estado-vacio__accion">{accion}</div>}
    </div>
  );
}
