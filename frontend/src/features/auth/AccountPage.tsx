import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { login, register } from "../../api/auth";
import { Button } from "../../components/ui/Button";
import { Icon } from "../../components/ui/Icon";
import { useAuthStore } from "../../store/authStore";

const loginSchema = z.object({
  correo: z.string().trim().email("Escribe un correo válido.").max(255),
  password: z.string().min(1, "Escribe tu contraseña."),
});

const registerSchema = z.object({
  nombre: z.string().trim().min(1, "Escribe tu nombre.").max(160),
  correo: z.string().trim().email("Escribe un correo válido.").max(255),
  password: z.string().min(6, "Usa al menos 6 caracteres.").max(72),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;
type Mode = "login" | "register";

function errorMessage(error: unknown) {
  const status = (error as { response?: { status?: number } } | undefined)
    ?.response?.status;
  if (!status)
    return "No se pudo conectar. Verifica tu conexión e intenta de nuevo.";
  if (status === 401) return "Correo o contraseña incorrectos.";
  if (status === 409) return "Ya existe una cuenta con ese correo.";
  if (status === 429)
    return "Demasiados intentos. Espera un momento y vuelve a probar.";
  return "No fue posible completar la solicitud. Intenta de nuevo.";
}

export function AccountPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [notice, setNotice] = useState("");
  const saveSession = useAuthStore((state) => state.login);
  const usuario = useAuthStore((state) => state.usuario);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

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
    onSuccess: ({ usuario: account, access_token }) => {
      saveSession(account, access_token);
      setNotice("");
      navigate("/pedidos");
    },
  });

  const registerMutation = useMutation({
    mutationFn: register,
    onSuccess: ({ usuario: account, access_token, requiere_confirmacion }) => {
      if (access_token) {
        saveSession(account, access_token);
        navigate("/pedidos");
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

  const pending = loginMutation.isPending || registerMutation.isPending;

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
              onClick={() => {
                logout();
                setNotice("");
              }}
            >
              <Icon name="logout" size={18} /> Cerrar sesión
            </Button>
          </div>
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
                {errorMessage(loginMutation.error)}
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
                placeholder="Mínimo 6 caracteres"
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
                {errorMessage(registerMutation.error)}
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
