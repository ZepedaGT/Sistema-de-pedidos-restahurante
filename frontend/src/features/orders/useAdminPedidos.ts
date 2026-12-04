import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getAdminOrders } from "../../api/orders";
import { useAuthStore } from "../../store/authStore";
import type { ConsultaAdminPedidos } from "../../types/orders";

export function useAdminPedidos(consulta: ConsultaAdminPedidos) {
  const usuarioId = useAuthStore((state) => state.usuario?.id);

  return useQuery({
    queryKey: [
      "admin-pedidos",
      usuarioId,
      consulta.estado ?? "",
      consulta.pagina ?? 1,
      consulta.limite ?? 15,
    ],
    queryFn: () => getAdminOrders(consulta),
    placeholderData: keepPreviousData,
  });
}
