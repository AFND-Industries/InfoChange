import { useState } from "react";
import Dropdown from "react-bootstrap/Dropdown";
import Navbar from "react-bootstrap/Navbar";
import {
  BoxArrowRight,
  CoinIcon,
  GraphUpArrow,
  Grid1x2,
  HouseDoor,
  List,
  MoonStars,
  PersonCircle,
  ShieldLock,
  Sun,
  X,
} from "../lib/icons";
import { Link, NavLink, useNavigate } from "react-router-dom";

import { useLogout, useSession } from "../hooks/useSession";
import { useTheme } from "../lib/theme";
import { useToast } from "../providers/ToastProvider";
import BusyOverlay from "./BusyOverlay";
import BrandMark from "./ui/BrandMark";

const BASE_ITEMS = [
  { to: "/", label: "Inicio", icon: <HouseDoor />, end: true },
  { to: "/coins", label: "Monedas", icon: <CoinIcon /> },
  { to: "/trading", label: "Trading", icon: <GraphUpArrow /> },
];

export function ThemeToggle() {
  const { resolved, toggle } = useTheme();
  const next = resolved === "dark" ? "claro" : "oscuro";

  return (
    <button
      type="button"
      className="ic-icon-btn"
      onClick={toggle}
      aria-label={`Cambiar a tema ${next}`}
      title={`Tema ${next}`}
    >
      {resolved === "dark" ? <Sun size={18} /> : <MoonStars size={18} />}
    </button>
  );
}

/**
 * Cabecera comun.
 *
 * El desplegable y el menu plegable son de react-bootstrap en lugar de usar
 * los atributos `data-bs-toggle`: asi no dependen del JavaScript global de
 * Bootstrap. La pagina activa la marca el router (`NavLink`), no `document.URL`.
 */
export default function Header() {
  const navigate = useNavigate();
  const { user, isAdmin, status } = useSession();
  const logout = useLogout();
  const toast = useToast();
  const [expanded, setExpanded] = useState(false);

  // El panel de administracion se ofrece segun el rol que envia el servidor.
  const items = isAdmin
    ? [...BASE_ITEMS, { to: "/admin", label: "Admin", icon: <ShieldLock />, admin: true }]
    : BASE_ITEMS;

  const close = () => setExpanded(false);

  const handleLogout = async () => {
    try {
      await logout.mutateAsync();
      close();
      navigate("/");
    } catch (error) {
      toast.error("No se ha podido cerrar la sesión", error.message);
    }
  };

  return (
    <header className="ic-header">
      <BusyOverlay show={logout.isPending} label="Cerrando sesión…" />

      <Navbar expand="lg" expanded={expanded} onToggle={setExpanded} className="p-0">
        <div className="ic-container ic-header__inner flex-wrap">
          <Link to="/" className="ic-brand" aria-label="InfoChange, ir al inicio" onClick={close}>
            <BrandMark />
          </Link>

          <div className="d-flex align-items-center gap-2 ms-auto d-lg-none">
            <ThemeToggle />
            <Navbar.Toggle aria-controls="ic-nav" aria-label="Abrir menú">
              {expanded ? <X size={22} /> : <List size={22} />}
            </Navbar.Toggle>
          </div>

          <Navbar.Collapse id="ic-nav" className="flex-grow-1">
            <nav aria-label="Principal" className="ms-lg-4">
              <ul className="ic-nav">
                {items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={close}
                      className={`ic-nav__link${item.admin ? " ic-nav__link--admin" : ""}`}
                    >
                      <span aria-hidden="true">{item.icon}</span>
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="ic-header__actions">
              <span className="d-none d-lg-inline-flex">
                <ThemeToggle />
              </span>

              {/*
                Mientras se resuelve la sesion no se pinta ninguna de las dos
                opciones, para no ensenar un "Entrar" que parpadea a quien ya
                tiene la sesion abierta.
              */}
              {status === "loading" ? null : user === null ? (
                <>
                  <Link to="/login" className="btn btn-light" onClick={close}>
                    Entrar
                  </Link>
                  <Link to="/register" className="btn btn-primary" onClick={close}>
                    Crear cuenta
                  </Link>
                </>
              ) : (
                <Dropdown align="end">
                  <Dropdown.Toggle
                    id="header-user-menu"
                    variant="light"
                    className="ic-user-toggle"
                  >
                    <PersonCircle size={18} aria-hidden="true" />
                    <span>{user.username}</span>
                  </Dropdown.Toggle>

                  <Dropdown.Menu>
                    <Dropdown.Item as={Link} to="/dashboard" onClick={close}>
                      <Grid1x2 className="me-2" aria-hidden="true" />
                      Panel de control
                    </Dropdown.Item>
                    <Dropdown.Divider />
                    <Dropdown.Item as="button" onClick={handleLogout} disabled={logout.isPending}>
                      <BoxArrowRight className="me-2" aria-hidden="true" />
                      Cerrar sesión
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              )}
            </div>
          </Navbar.Collapse>
        </div>
      </Navbar>
    </header>
  );
}
