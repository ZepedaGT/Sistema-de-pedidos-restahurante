import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { Icon } from "../ui/Icon";
import { Header } from "./Header";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const usuario = useAuthStore((state) => state.usuario);
  const esAdministrador = usuario?.rol === "ADMINISTRADOR";
  const { pathname, hash } = useLocation();
  const enlacesMoviles = [
    {
      to: "/",
      label: "Inicio",
      icon: "home" as const,
      activo: pathname === "/" && hash !== "#productos",
    },
    {
      to: "/#productos",
      label: "Catálogo",
      icon: "spark" as const,
      activo: pathname === "/" && hash === "#productos",
    },
    {
      to: "/carrito",
      label: "Carrito",
      icon: "shoppingCart" as const,
      activo: pathname === "/carrito",
    },
    {
      to: esAdministrador ? "/admin/pedidos" : "/pedidos",
      label: esAdministrador ? "Pedidos" : "Mis pedidos",
      icon: "receipt" as const,
      activo:
        pathname === (esAdministrador ? "/admin/pedidos" : "/pedidos"),
    },
  ];

  return (
    <div className="app-shell min-h-screen bg-ink text-paper">
      <Header />

      <main className="page-content max-[800px]:pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>

      <footer className="site-footer">
        <span>LIAO LIAO</span>
        <span className="site-footer__rule" />
        <span>Hecho para disfrutar sin prisa.</span>
      </footer>

      <nav
        className="mobile-navigation fixed inset-x-0 bottom-0 z-30 hidden min-h-[calc(62px+env(safe-area-inset-bottom))] grid-cols-4 border-t border-[rgba(192,192,192,0.34)] bg-[#151515]/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 shadow-[0_-8px_24px_rgba(0,0,0,0.24)] backdrop-blur-xl max-[800px]:grid"
        aria-label="Navegación móvil"
      >
        {enlacesMoviles.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className={`mobile-navigation__link grid min-w-0 content-center justify-items-center gap-1 text-[9px] no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--color-red-light)]${
              link.activo ? " is-active" : ""
            }`}
          >
            <Icon name={link.icon} size={20} />
            <span className="truncate">{link.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
