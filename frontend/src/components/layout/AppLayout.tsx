import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { Icon } from "../ui/Icon";

interface AppLayoutProps {
  children: ReactNode;
}

const links = [
  { to: "/", label: "Inicio", icon: "home" as const, end: true },
  { to: "/pedidos", label: "Mis pedidos", icon: "receipt" as const },
  { to: "/cuenta", label: "Mi cuenta", icon: "user" as const },
];

export function AppLayout({ children }: AppLayoutProps) {
  const usuario = useAuthStore((state) => state.usuario);

  return (
    <div className="app-shell min-h-screen bg-ink text-paper">
      <header className="site-header">
        <div className="site-header__inner">
          <Link className="brand" to="/" aria-label="Restaurante, inicio">
            <span className="brand__seal">R</span>
            <span className="brand__copy">
              <span className="brand__name">RESTAURANTE</span>
              <span className="brand__caption">SABOR · ORIGEN · CUIDADO</span>
            </span>
          </Link>

          <nav className="desktop-nav" aria-label="Navegación principal">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `desktop-nav__link${isActive ? " is-active" : ""}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <Link className="header-account" to="/cuenta">
            <span className="header-account__dot" />
            <span>{usuario?.nombre_completo?.split(" ")[0] ?? "Acceder"}</span>
            <Icon name="chevron" size={16} />
          </Link>
        </div>
      </header>

      <main className="page-content">{children}</main>

      <footer className="site-footer">
        <span>RESTAURANTE</span>
        <span className="site-footer__rule" />
        <span>Hecho para disfrutar sin prisa.</span>
      </footer>

      <nav className="mobile-nav" aria-label="Navegación móvil">
        {links.map((link) => (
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
