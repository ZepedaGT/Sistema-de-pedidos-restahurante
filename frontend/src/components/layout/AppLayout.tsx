import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { Icon } from "../ui/Icon";
import { Header } from "./Header";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const usuario = useAuthStore((state) => state.usuario);
  const esAdministrador = usuario?.rol === "ADMINISTRADOR";
  const enlacesMoviles = [
    { to: "/", label: "Catálogo", icon: "home" as const, end: true },
    { to: "/carrito", label: "Carrito", icon: "shoppingCart" as const },
    usuario
      ? esAdministrador
        ? {
            to: "/admin/pedidos",
            label: "Pedidos admin",
            icon: "receipt" as const,
          }
        : { to: "/pedidos", label: "Mis pedidos", icon: "receipt" as const }
      : { to: "/cuenta", label: "Cuenta", icon: "user" as const },
  ];

  return (
    <div className="app-shell min-h-screen bg-ink text-paper">
      <Header />

      <main className="page-content">{children}</main>

      <footer className="site-footer">
        <span>RESTAURANTE</span>
        <span className="site-footer__rule" />
        <span>Hecho para disfrutar sin prisa.</span>
      </footer>

      <nav className="mobile-nav" aria-label="Navegación móvil">
        {enlacesMoviles.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `mobile-nav__link${isActive ? " is-active" : ""}`
            }
          >
            <Icon name={link.icon} size={20} />
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
