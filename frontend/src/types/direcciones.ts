export interface DireccionGuardada {
  id: string;
  nombre_referencia: string | null;
  departamento: string;
  municipio: string;
  direccion_completa: string;
  referencias_adicionales: string | null;
  telefono_contacto: string;
  es_direccion_principal: boolean;
}

export interface GuardarDireccionInput {
  nombre_referencia?: string;
  direccion_completa: string;
  referencias_adicionales?: string;
  telefono_contacto: string;
}
