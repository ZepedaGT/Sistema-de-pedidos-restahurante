import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

export function RutaProtegida({ children }: { children: ReactNode }) {
  const location = useLocation();
  const authenticated = useAuthStore(
    (state) => state.isAuthenticated && Boolean(state.usuario),
  );

  if (!authenticated) {
    return (
      <Navigate
        to="/cuenta"
        state={{ from: location }}
        replace
      />
    );
  }
  return children;
}
