import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

export function RutaAdmin({ children }: { children: ReactNode }) {
  const esAdministrador = useAuthStore(
    (state) => state.usuario?.rol === "ADMINISTRADOR",
  );
  return esAdministrador ? children : <Navigate to="/" replace />;
}
