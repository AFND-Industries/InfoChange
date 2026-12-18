import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Alert from "react-bootstrap/Alert";

import AuthLayout from "../../components/AuthLayout";
import BusyOverlay from "../../components/BusyOverlay";
import OAuthButtons from "../../components/OAuthButtons";
import Panel from "../../components/ui/Panel";
import { oauthErrorMessage } from "../../hooks/useOAuth";
import { useLogin } from "../../hooks/useSession";
import { ApiError } from "../../lib/api";
import { ArrowRight, Eye, EyeSlash } from "../../lib/icons";

/**
 * Traduce el fallo de la peticion a un aviso para el usuario. `ApiError` ya trae
 * el mensaje redactado en espanol; solo el limite de intentos merece un texto
 * propio, porque conviene explicar que hay que esperar y no volver a probar.
 */
function describeError(error) {
  if (!(error instanceof ApiError)) {
    return {
      variant: "danger",
      message: "No se ha podido iniciar sesión. Inténtalo de nuevo.",
    };
  }

  if (error.code === "TOO_MANY_REQUESTS") {
    return {
      variant: "warning",
      message:
        "Demasiados intentos de acceso. Espera unos minutos antes de volver a intentarlo.",
    };
  }

  return { variant: "danger", message: error.message };
}

/**
 * Devuelve a donde ir despues de entrar. `RequireAuth` guarda en el estado de
 * navegacion la ruta que el usuario intentaba abrir.
 *
 * Solo se admite una ruta interna. Ademas de "//", se rechaza la barra
 * invertida: los navegadores la tratan como separador, de modo que "/\ejemplo"
 * acaba navegando a otro dominio. Es el mismo agujero que arrastraba React
 * Router (CVE-2025-68470), y conviene no depender de que la libreria lo filtre.
 */
function safeRedirect(from) {
  if (typeof from !== "string") return "/dashboard";

  const interna = /^\/[^/\\]/.test(from) || from === "/";
  return interna && !from.includes("\\") ? from : "/dashboard";
}

function Login() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  // Vuelta fallida de Google o GitHub: el servidor redirige aqui con un codigo.
  const oauthError = oauthErrorMessage(searchParams.get("oauth_error"));
  const navigate = useNavigate();
  const login = useLogin();

  // El registro puede enviar aqui el correo recien dado de alta.
  const [identifier, setIdentifier] = useState(() => location.state?.email ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");

  const alert = formError
    ? { variant: "danger", message: formError }
    : login.error
      ? describeError(login.error)
      : null;

  const clearAlert = () => {
    if (formError) setFormError("");
    if (login.error) login.reset();
  };

  const onSubmit = (event) => {
    event.preventDefault();

    const username = identifier.trim();
    if (!username || !password) {
      login.reset();
      setFormError("Introduce tu usuario o correo y tu contraseña.");
      return;
    }

    setFormError("");
    login.mutate(
      { username, password },
      {
        onSuccess: () =>
          navigate(safeRedirect(location.state?.from), { replace: true }),
      },
    );
  };

  return (
    <AuthLayout>
      <BusyOverlay show={login.isPending} label="Iniciando sesión…" />

      <p className="ic-eyebrow">Bienvenido de nuevo</p>
      <h1 className="display-5 fw-bold mb-4" style={{ letterSpacing: "-0.03em" }}>
        Entra en tu cuenta
      </h1>

      <Panel>
        {oauthError ? (
          <Alert
            variant="danger"
            dismissible
            closeLabel="Cerrar alerta"
            onClose={() => setSearchParams({}, { replace: true })}
          >
            {oauthError}
          </Alert>
        ) : null}

        <OAuthButtons redirect={safeRedirect(location.state?.from)} />

        <form onSubmit={onSubmit} noValidate>
          <div className="mb-3">
            <label htmlFor="userInput" className="form-label">
              Usuario o correo electrónico
            </label>
            <input
              type="text"
              className="form-control form-control-lg"
              value={identifier}
              id="userInput"
              name="username"
              autoComplete="username"
              placeholder="usuario o correo@ejemplo.com"
              aria-required="true"
              autoFocus={!identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                clearAlert();
              }}
            />
          </div>

          <div className="mb-4">
            <label htmlFor="passInput" className="form-label">
              Contraseña
            </label>
            <div className="input-group input-group-lg">
              <input
                type={showPassword ? "text" : "password"}
                className="form-control"
                value={password}
                id="passInput"
                name="password"
                autoComplete="current-password"
                aria-required="true"
                autoFocus={Boolean(identifier)}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearAlert();
                }}
              />
              <button
                type="button"
                className="btn btn-light"
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                aria-pressed={showPassword}
                title={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? <EyeSlash aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </button>
            </div>
          </div>

          {alert ? (
            <Alert
              variant={alert.variant}
              dismissible
              closeLabel="Cerrar alerta"
              onClose={clearAlert}
            >
              {alert.message}
            </Alert>
          ) : null}

          <button
            type="submit"
            className="btn btn-primary btn-lg w-100"
            disabled={login.isPending}
          >
            Entrar <ArrowRight aria-hidden="true" />
          </button>
        </form>
      </Panel>

      <p className="mt-4 mb-0 text-center">
        ¿Aún no tienes cuenta?{" "}
        <Link to="/register" className="ic-link-arrow">
          Regístrate gratis
        </Link>
      </p>
    </AuthLayout>
  );
}

export default Login;
