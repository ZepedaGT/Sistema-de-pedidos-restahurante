import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getAdminOrders } from "../../api/orders";
import type { ConsultaAdminPedidos } from "../../types/orders";

export function useAdminPedidos(consulta: ConsultaAdminPedidos) {
  return useQuery({
    queryKey: [
      "admin-pedidos",
      consulta.estado ?? "",
      consulta.pagina ?? 1,
      consulta.limite ?? 15,
    ],
    queryFn: () => getAdminOrders(consulta),
    placeholderData: keepPreviousData,
  });
}
