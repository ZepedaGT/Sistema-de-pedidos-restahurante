import type { ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

export function RutaAdmin({ children }: { children: ReactNode }) {
  const esAdministrador = useAuthStore(
    (state) => state.usuario?.rol === "ADMINISTRADOR",
  );
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  if (!hasHydrated) return null;
  if (!isAuthenticated) return <Navigate to="/cuenta" replace />;
  if (!esAdministrador) {
    return (
      <section className="content-width py-12" role="alert">
        <h1 className="text-2xl font-bold">Acceso restringido</h1>
        <p className="mt-2">
          Tu cuenta inició sesión, pero no tiene permisos de administración.
          Solicita verificar el rol asignado a tu perfil.
        </p>
        <Link className="button button--secondary mt-4" to="/">
          Volver al catálogo
        </Link>
      </section>
    );
  }
  return children;
}
