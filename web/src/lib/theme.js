import { useSyncExternalStore } from "react";

/**
 * Tema claro/oscuro.
 *
 * Por defecto se sigue al sistema. Si el usuario lo cambia a mano, la eleccion
 * se recuerda en este navegador (localStorage, siempre dentro de try/catch:
 * en modo privado o con el almacenamiento bloqueado puede lanzar).
 *
 * En <html> se fijan dos atributos:
 * - `data-theme`: solo cuando hay eleccion explicita; sin el, los tokens CSS
 *   siguen a `prefers-color-scheme`.
 * - `data-bs-theme`: siempre el tema resuelto, para los componentes de
 *   Bootstrap que lo consultan.
 */
const STORAGE_KEY = "ic-theme";
const listeners = new Set();
const media =
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

function readStored() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

let mode = typeof window === "undefined" ? "system" : readStored();
let snapshot = computeSnapshot();

function computeSnapshot() {
  const resolved = mode === "system" ? (media?.matches ? "dark" : "light") : mode;
  return { mode, resolved };
}

function apply() {
  snapshot = computeSnapshot();
  const root = document.documentElement;
  if (mode === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", mode);
  root.setAttribute("data-bs-theme", snapshot.resolved);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", snapshot.resolved === "dark" ? "#16140f" : "#f6f1e7");

  listeners.forEach((listener) => listener());
}

/** Se llama una vez antes de montar React para evitar un destello de tema. */
export function initTheme() {
  apply();
  media?.addEventListener?.("change", () => {
    if (mode === "system") apply();
  });
}

export function setThemeMode(next) {
  mode = next;
  try {
    if (next === "system") window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, next);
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
