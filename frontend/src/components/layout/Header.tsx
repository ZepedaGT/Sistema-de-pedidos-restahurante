import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  const [menuAbierto, setMenuAbierto] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  const cantidadCarrito = items.reduce((total, item) => total + item.cantidad, 0);
  const cuentaActiva = isAuthenticated && usuario;
  const esAdministrador = usuario?.rol === "ADMINISTRADOR";

  useEffect(() => {
    if (!menuAbierto) return;

    const menu = menuRef.current;
    const elementos = menu?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled])',
    );
    elementos?.[0]?.focus();

    const manejarTeclado = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuAbierto(false);
        return;
      }

      if (event.key !== "Tab" || !elementos?.length) return;
      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];
      if (event.shiftKey && document.activeElement === primero) {
        event.preventDefault();
        ultimo.focus();
      } else if (!event.shiftKey && document.activeElement === ultimo) {
        event.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener("keydown", manejarTeclado);
    return () => {
      document.removeEventListener("keydown", manejarTeclado);
      menuButtonRef.current?.focus();
    };
  }, [menuAbierto]);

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
    setMenuAbierto(false);
  };

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <button
          ref={menuButtonRef}
          type="button"
          className="header-menu-button"
          aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuAbierto}
          aria-controls="site-menu"
          onClick={() => setMenuAbierto((abierto) => !abierto)}
        >
          <Icon name={menuAbierto ? "x" : "menu"} size={24} />
        </button>

        <Link className="brand" to="/" aria-label="LIAO LIAO, catálogo">
          <img src="/logo-liao.jpg" alt="LIAO LIAO" />
        </Link>

        <div className="header-tools">
          <Link
            className="header-cart"
            to="/carrito"
            aria-label={`Carrito, ${cantidadCarrito} productos`}
          >
            <Icon name="shoppingCart" size={19} />
            <span className="header-cart__count">{cantidadCarrito}</span>
          </Link>
          <Link
            className="header-account"
            to="/cuenta"
            aria-label={cuentaActiva ? "Mi cuenta" : "Iniciar sesión"}
            title={cuentaActiva ? usuario.nombre_completo : "Iniciar sesión"}
          >
            <Icon name="user" size={21} />
          </Link>
        </div>
      </div>
      {menuAbierto && (
        <div className="site-menu-layer">
          <button
            type="button"
            className="site-menu-backdrop"
            aria-label="Cerrar menú"
            onClick={() => setMenuAbierto(false)}
          />
          <aside
            ref={menuRef}
            id="site-menu"
            className="site-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
          >
            <Link to="/" onClick={() => setMenuAbierto(false)}>
              Catálogo
            </Link>
            <Link to="/pedidos" onClick={() => setMenuAbierto(false)}>
              Mis pedidos
            </Link>
            <Link to="/cuenta" onClick={() => setMenuAbierto(false)}>
              Cuenta
            </Link>
            {esAdministrador && (
              <Link to="/admin" onClick={() => setMenuAbierto(false)}>
                Administrar
              </Link>
            )}
            {cuentaActiva ? (
              <button
                type="button"
                disabled={cerrandoSesion}
                onClick={() => void cerrarSesion()}
              >
                {cerrandoSesion ? "Cerrando sesión…" : "Cerrar sesión"}
              </button>
            ) : (
              <Link to="/cuenta" onClick={() => setMenuAbierto(false)}>
                Iniciar sesión
              </Link>
            )}
          </aside>
        </div>
      )}
      {logoutError && (
        <p className="header-error" role="alert">
          {logoutError}
        </p>
      )}
    </header>
  );
}
