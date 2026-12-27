import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  login,
  logout as logoutFromBackend,
  register,
  resolveGoogleProfile,
} from "../../api/auth";
import { ERRORES_LOGIN, ERRORES_REGISTRO, erroresPorCampo, mensajeError } from "../../api/errors";
import { getSupabaseClient, isSupabaseConfigured } from "../../api/supabase";
import { Button } from "../../components/ui/Button";
import { Icon } from "../../components/ui/Icon";
import { useAuthStore } from "../../store/authStore";
import {
  loginSchema,
  registerSchema,
  type LoginValues,
  type RegisterValues,
} from "./schemas";
type Mode = "login" | "register";

export function AccountPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [notice, setNotice] = useState("");
  const oauthCallbackHandled = useRef(false);
  const saveSession = useAuthStore((state) => state.login);
  const usuario = useAuthStore((state) => state.usuario);
  const accessToken = useAuthStore((state) => state.token);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (
    location.state as {
      from?: { pathname?: string; search?: string; hash?: string };
    } | null
  )?.from;
  const returnTo =
    from?.pathname?.startsWith("/") && !from.pathname.startsWith("//")
      ? `${from.pathname}${from.search ?? ""}${from.hash ?? ""}`
      : "/";

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { correo: "", password: "" },
  });
  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { nombre: "", correo: "", password: "" },
  });

  const loginMutation = useMutation({
    mutationFn: login,
    meta: { manejaError: true },
    onError: (error) => {
      for (const [campo, mensaje] of Object.entries(erroresPorCampo(error))) {
        if (campo === "correo" || campo === "password") {
          loginForm.setError(campo, { message: mensaje });
        }
      }
    },
    onSuccess: ({
      usuario: account,
      access_token,
      refresh_token,
      expires_at,
    }) => {
      saveSession(account, access_token, refresh_token, expires_at);
      setNotice("");
      navigate(returnTo, { replace: true });
    },
  });

  const registerMutation = useMutation({
    mutationFn: register,
    meta: { manejaError: true },
    onError: (error) => {
      for (const [campo, mensaje] of Object.entries(erroresPorCampo(error))) {
        if (
          campo === "nombre" ||
          campo === "correo" ||
          campo === "password"
        ) {
          registerForm.setError(campo, { message: mensaje });
        }
      }
    },
    onSuccess: ({
      usuario: account,
      access_token,
      refresh_token,
      expires_at,
      requiere_confirmacion,
    }) => {
      if (access_token) {
        saveSession(account, access_token, refresh_token, expires_at);
        navigate(returnTo, { replace: true });
        return;
      }
      setNotice(
        requiere_confirmacion
          ? "Revisa tu correo para confirmar la cuenta. Después podrás iniciar sesión."
          : "La cuenta se creó. Inicia sesión para continuar.",
      );
      setMode("login");
    },
  });

  const googleMutation = useMutation({
    mutationFn: async () => {
      const { error } = await getSupabaseClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/cuenta` },
      });
      if (error) throw error;
    },
    onError: () => {
      setNotice(
        isSupabaseConfigured
          ? "No fue posible iniciar sesión con Google. Intenta de nuevo."
          : "Google OAuth no está configurado. El acceso con correo sigue disponible.",
      );
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      let backendError: unknown;
      if (accessToken && refreshToken) {
        try {
          await logoutFromBackend(refreshToken);
        } catch (error) {
          backendError = error;
        }
      }
      if (isSupabaseConfigured) {
        const { error } = await getSupabaseClient().auth.signOut();
        if (error) throw error;
      }
      if (backendError) throw backendError;
    },
    onSuccess: () => {
      logout();
      setNotice("");
    },
    onError: () => {
      logout();
      setNotice(
        "Se cerró la sesión localmente, pero no se pudo confirmar el cierre en Supabase.",
      );
    },
  });

  useEffect(() => {
    if (!isSupabaseConfigured || oauthCallbackHandled.current) return;
    oauthCallbackHandled.current = true;
    let active = true;

    const completeGoogleSignIn = async () => {
      const { data, error } = await getSupabaseClient().auth.getSession();
      if (error) throw error;
      const session = data.session;
      if (!session) return;

      const providers = session.user.app_metadata.providers;
      if (
        session.user.app_metadata.provider !== "google" &&
        (!Array.isArray(providers) || !providers.includes("google"))
      ) {
        return;
      }

      const account = await resolveGoogleProfile(session.access_token);
      if (!active) return;
      saveSession(
        account,
        session.access_token,
        session.refresh_token,
        session.expires_at ?? null,
      );
      navigate(returnTo, { replace: true });
    };

    void completeGoogleSignIn().catch(() => {
      if (active) {
        setNotice(
          "No fue posible validar tu sesión de Google. Vuelve a intentar.",
        );
      }
    });

    return () => {
      active = false;
    };
  }, [navigate, returnTo, saveSession]);

  const pending =
    loginMutation.isPending ||
    registerMutation.isPending ||
    googleMutation.isPending;

  if (usuario && from?.pathname) {
    return <Navigate to={returnTo} replace />;
  }

  if (usuario) {
    return (
      <section className="account-page content-width">
        <div className="account-card account-card--profile">
          <span className="profile-seal">
            <Icon name="user" size={26} />
          </span>
          <span className="eyebrow">TU CUENTA</span>
          <h1>Qué gusto verte, {usuario.nombre_completo.split(" ")[0]}.</h1>
          <p className="account-card__email">{usuario.correo}</p>
          <div className="profile-actions">
            <Link className="button button--primary" to="/pedidos">
              Ver mis pedidos <Icon name="arrow" size={18} />
            </Link>
            <Button
              variant="secondary"
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
            >
              <Icon name="logout" size={18} />
              {logoutMutation.isPending ? "Cerrando…" : "Cerrar sesión"}
            </Button>
          </div>
          {notice && (
            <p className="form-alert form-alert--error" role="status">
              {notice}
            </p>
          )}
          <p className="profile-note">
            <Icon name="lock" size={15} /> Tu sesión está protegida por Supabase
            Auth.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="account-page content-width">
      <div className="account-aside">
        <span className="eyebrow">UN ESPACIO PARA TI</span>
        <h1>Un buen momento empieza con una buena mesa.</h1>
        <p>
          Accede a tu cuenta para consultar y seguir tus pedidos en un solo
          lugar.
        </p>
        <div className="aside-stamp">
          用心
          <br />
          HECHO CON CUIDADO
        </div>
      </div>

      <div className="account-card">
        <span className="eyebrow">
          {mode === "login" ? "BIENVENIDO DE VUELTA" : "EMPIEZA AQUÍ"}
        </span>
        <h2>{mode === "login" ? "Inicia sesión" : "Crea tu cuenta"}</h2>
        <p className="account-card__sub">
          {mode === "login"
            ? "Ingresa tus datos para continuar."
            : "Solo toma un momento. Tus datos se guardan de forma segura."}
        </p>

        <div
          className="account-tabs"
          role="tablist"
          aria-label="Acceso a cuenta"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={mode === "login" ? "is-active" : ""}
            onClick={() => {
              setMode("login");
              setNotice("");
            }}
          >
            Ingresar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={mode === "register" ? "is-active" : ""}
            onClick={() => {
              setMode("register");
              setNotice("");
            }}
          >
            Crear cuenta
          </button>
        </div>

        <Button
          variant="secondary"
          fullWidth
          disabled={pending || !isSupabaseConfigured}
          onClick={() => googleMutation.mutate()}
        >
          {googleMutation.isPending ? "Conectando…" : "Continuar con Google"}
        </Button>
        {!isSupabaseConfigured && (
          <p className="account-card__sub" role="status">
            Google OAuth requiere configurar VITE_SUPABASE_URL y
            VITE_SUPABASE_ANON_KEY en el frontend.
          </p>
        )}
        <p className="account-card__sub">O usa tu correo y contraseña.</p>

        {mode === "login" ? (
          <form
            className="account-form"
            noValidate
            onSubmit={loginForm.handleSubmit((values) => {
              setNotice("");
              loginMutation.mutate(values);
            })}
          >
            <label className="field">
              <span>Correo electrónico</span>
              <input
                type="email"
                autoComplete="email"
                placeholder="tu@correo.com"
                {...loginForm.register("correo")}
              />
              {loginForm.formState.errors.correo && (
                <span className="field-error">
                  {loginForm.formState.errors.correo.message}
                </span>
              )}
            </label>
            <label className="field">
              <span>Contraseña</span>
              <input
                type="password"
                autoComplete="current-password"
                placeholder="Tu contraseña"
                {...loginForm.register("password")}
              />
              {loginForm.formState.errors.password && (
                <span className="field-error">
                  {loginForm.formState.errors.password.message}
                </span>
              )}
            </label>
            {loginMutation.isError && (
              <p className="form-alert form-alert--error" role="alert">
                {mensajeError(loginMutation.error, ERRORES_LOGIN)}
              </p>
            )}
            {notice && (
              <p className="form-alert form-alert--success" role="status">
                {notice}
              </p>
            )}
            <Button type="submit" fullWidth disabled={pending}>
              {pending ? "Ingresando…" : "Ingresar a mi cuenta"}{" "}
              <Icon
                name={pending ? "loader" : "arrow"}
                size={18}
                className={pending ? "spin" : ""}
              />
            </Button>
          </form>
        ) : (
          <form
            className="account-form"
            noValidate
            onSubmit={registerForm.handleSubmit((values) => {
              setNotice("");
              registerMutation.mutate(values);
            })}
          >
            <label className="field">
              <span>Nombre completo</span>
              <input
                autoComplete="name"
                placeholder="Cómo te llamas"
                {...registerForm.register("nombre")}
              />
              {registerForm.formState.errors.nombre && (
                <span className="field-error">
                  {registerForm.formState.errors.nombre.message}
                </span>
              )}
            </label>
            <label className="field">
              <span>Correo electrónico</span>
              <input
                type="email"
                autoComplete="email"
                placeholder="tu@correo.com"
                {...registerForm.register("correo")}
              />
              {registerForm.formState.errors.correo && (
                <span className="field-error">
                  {registerForm.formState.errors.correo.message}
                </span>
              )}
            </label>
            <label className="field">
              <span>Contraseña</span>
              <input
                type="password"
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
                {...registerForm.register("password")}
              />
              {registerForm.formState.errors.password && (
                <span className="field-error">
                  {registerForm.formState.errors.password.message}
                </span>
              )}
            </label>
            {registerMutation.isError && (
              <p className="form-alert form-alert--error" role="alert">
                {mensajeError(registerMutation.error, ERRORES_REGISTRO)}
              </p>
            )}
            {notice && (
              <p className="form-alert form-alert--success" role="status">
                {notice}
              </p>
            )}
            <Button type="submit" fullWidth disabled={pending}>
              {pending ? "Creando cuenta…" : "Crear mi cuenta"}{" "}
              <Icon
                name={pending ? "loader" : "arrow"}
                size={18}
                className={pending ? "spin" : ""}
              />
            </Button>
          </form>
        )}
        <p className="account-card__security">
          <Icon name="lock" size={15} /> Tus credenciales se gestionan con
          Supabase Auth.
        </p>
      </div>
    </section>
  );
}
