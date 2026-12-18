import { useSyncExternalStore } from "react";

/**
 * Tema: oscuro por defecto, con claro y "como el sistema" como opciones.
 *
 * La eleccion se recuerda en este navegador (localStorage, siempre dentro de
 * try/catch: en modo privado o con el almacenamiento bloqueado puede lanzar).
 *
 * En <html> se fijan dos atributos:
 * - `data-theme`: "dark", "light" o "system". Los tokens CSS pintan oscuro si
 *   no hay atributo, de modo que antes de cargar el JavaScript ya sale bien.
 * - `data-bs-theme`: el tema resuelto, para los componentes de Bootstrap.
 */
const STORAGE_KEY = "ic-theme";
const MODES = ["dark", "light", "system"];
const DEFAULT_MODE = "dark";

const listeners = new Set();
const media =
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: light)")
    : null;

function readStored() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return MODES.includes(value) ? value : DEFAULT_MODE;
  } catch {
    return DEFAULT_MODE;
  }
}

let mode = typeof window === "undefined" ? DEFAULT_MODE : readStored();
let snapshot = computeSnapshot();

function computeSnapshot() {
  const resolved = mode === "system" ? (media?.matches ? "light" : "dark") : mode;
  return { mode, resolved };
}

function apply() {
  snapshot = computeSnapshot();
  const root = document.documentElement;
  root.setAttribute("data-theme", mode);
  root.setAttribute("data-bs-theme", snapshot.resolved);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", snapshot.resolved === "dark" ? "#0a0c0d" : "#f3f2ee");

  listeners.forEach((listener) => listener());
}

/** Se llama una vez antes de montar React. */
export function initTheme() {
  apply();
  media?.addEventListener?.("change", () => {
    if (mode === "system") apply();
  });
}

export function setThemeMode(next) {
  mode = MODES.includes(next) ? next : DEFAULT_MODE;
  try {
    if (mode === DEFAULT_MODE) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Sin almacenamiento la eleccion dura lo que dure la pestana.
  }
  apply();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => snapshot;

export function useTheme() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return {
    ...current,
    toggle: () => setThemeMode(current.resolved === "dark" ? "light" : "dark"),
  };
}
