import { api } from "./axios";
import type {
  DireccionGuardada,
  GuardarDireccionInput,
} from "../types/direcciones";

export async function listarDirecciones() {
  const { data } = await api.get<DireccionGuardada[]>("/pedidos/direcciones");
  return data;
}

export async function guardarDireccion(input: GuardarDireccionInput) {
  const { data } = await api.post<DireccionGuardada>(
    "/pedidos/direcciones",
    input,
  );
  return data;
}

export async function eliminarDireccion(id: string) {
  const { data } = await api.delete<{ mensaje: string }>(
    `/pedidos/direcciones/${id}`,
  );
  return data;
}
