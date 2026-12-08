import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { logout as logoutFromBackend } from "../../api/auth";
import { mensajeError } from "../../api/errors";
import { getSupabaseClient, isSupabaseConfigured } from "../../api/supabase";
import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cartStore";
import { Icon } from "../ui/Icon";

export function Header() {
  const usuario = useAuthStore((state) => state.usuario);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const cerrarSesionLocal = useAuthStore((state) => state.logout);
  const items = useCartStore((state) => state.items);
  const [logoutError, setLogoutError] = useState("");
  const [cerrandoSesion, setCerrandoSesion] = useState(false);
  const navigate = useNavigate();
  const cantidadCarrito = items.reduce((total, item) => total + item.cantidad, 0);
  const cuentaActiva = isAuthenticated && usuario;
  const esAdministrador = usuario?.rol === "ADMINISTRADOR";

  const cerrarSesion = async () => {
    setCerrandoSesion(true);
    setLogoutError("");
    let fallo: unknown;

    if (refreshToken) {
      try {
        await logoutFromBackend(refreshToken);
      } catch (error) {
        fallo = error;
      }
    }

    if (isSupabaseConfigured) {
      try {
        const { error } = await getSupabaseClient().auth.signOut();
        if (error && !fallo) fallo = error;
      } catch (error) {
        if (!fallo) fallo = error;
      }
    }

    cerrarSesionLocal();
    setCerrandoSesion(false);
    if (fallo) {
      setLogoutError(mensajeError(fallo));
    } else {
      navigate("/");
    }
  };

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link className="brand" to="/" aria-label="Restaurante, catálogo">
          <span className="brand__seal">R</span>
          <span className="brand__copy">
            <span className="brand__name">RESTAURANTE</span>
            <span className="brand__caption">SABOR · ORIGEN · CUIDADO</span>
          </span>
        </Link>

        <nav className="desktop-nav" aria-label="Navegación principal">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `desktop-nav__link${isActive ? " is-active" : ""}`
            }
          >
            Catálogo
          </NavLink>
          {cuentaActiva && (
            <NavLink
              to={esAdministrador ? "/admin/pedidos" : "/pedidos"}
              className={({ isActive }) =>
                `desktop-nav__link${isActive ? " is-active" : ""}`
              }
            >
              {esAdministrador ? "Pedidos admin" : "Mis pedidos"}
            </NavLink>
          )}
        </nav>

        <div className="header-tools">
          {esAdministrador && (
            <Link className="header-admin" to="/admin">
              Administrar
            </Link>
          )}
          <Link
            className="header-cart"
            to="/carrito"
            aria-label={`Carrito, ${cantidadCarrito} productos`}
          >
            <Icon name="shoppingCart" size={19} />
            <span>Carrito</span>
            <span className="header-cart__count">{cantidadCarrito}</span>
          </Link>
          {cuentaActiva ? (
            <div className="header-user">
              <Link
                className="header-user__name"
                to="/cuenta"
                aria-label="Mi perfil"
                title={usuario.nombre_completo}
              >
                {usuario.nombre_completo.split(" ")[0]}
              </Link>
              <button
                type="button"
                className="header-logout"
                disabled={cerrandoSesion}
                onClick={() => void cerrarSesion()}
              >
                {cerrandoSesion ? "Cerrando…" : "Cerrar sesión"}
              </button>
            </div>
          ) : (
            <Link className="header-account" to="/cuenta">
              <Icon name="user" size={17} />
              Iniciar sesión
            </Link>
          )}
        </div>
      </div>
      {logoutError && (
        <p className="header-error" role="alert">
          {logoutError}
        </p>
      )}
    </header>
  );
}
